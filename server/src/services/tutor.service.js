import { tutorRepository } from '../repositories/tutor.repository.js';
import { sessionRepository } from '../repositories/session.repository.js';
import { problemRepository } from '../repositories/problem.repository.js';
import { activityRepository } from '../repositories/activity.repository.js';
import { statisticsRepository } from '../repositories/statistics.repository.js';
import { executionRepository } from '../repositories/execution.repository.js';
import { submissionRepository } from '../repositories/submission.repository.js';
import { geminiService } from './gemini.service.js';
import { guardrailService } from './guardrail.service.js';
import { buildTutorPrompt } from '../utils/promptBuilder.js';

export class TutorService {
  async requestHint({ userId, sessionId, message = '', code = '', hintLevel = 1, mode = 'socratic', requestId, executionId, submissionId }) {
    const session = await sessionRepository.findById(sessionId);
    if (!session) {
      const err = new Error('Practice session not found.');
      err.status = 404;
      err.isPublic = true;
      throw err;
    }

    if (session.user_id !== userId) {
      const err = new Error('Access denied. This session belongs to another student.');
      err.status = 403;
      err.isPublic = true;
      throw err;
    }

    const existingInteraction = await tutorRepository.findByRequestId(requestId);
    if (existingInteraction) {
      const state = await tutorRepository.findSessionState(sessionId);
      const respData = typeof existingInteraction.response === 'string'
        ? JSON.parse(existingInteraction.response)
        : existingInteraction.response;

      return {
        id: existingInteraction.id,
        mode: existingInteraction.mode,
        hintLevel: existingInteraction.hint_level,
        hint: respData.hint,
        guidingQuestion: respData.guidingQuestion,
        concepts: respData.concepts || [],
        nextAction: respData.nextAction,
        suspectedIssue: respData.suspectedIssue || null,
        highestUnlockedLevel: state?.highest_unlocked_level || existingInteraction.hint_level,
        source: existingInteraction.response_source,
        createdAt: existingInteraction.created_at,
      };
    }

    let sessionState = await tutorRepository.findSessionState(sessionId);
    if (!sessionState) {
      sessionState = await tutorRepository.upsertSessionState(sessionId, 1, 0);
    }

    const highestUnlocked = sessionState.highest_unlocked_level || 1;
    if (hintLevel > highestUnlocked) {
      const err = new Error(
        `Hint Level ${hintLevel} is locked. You must review Level ${highestUnlocked} guidance before unlocking Level ${hintLevel}.`
      );
      err.status = 400;
      err.isPublic = true;
      throw err;
    }

    const inputCheck = guardrailService.validateInput({ message, code, hintLevel, mode });
    if (!inputCheck.safe) {
      const err = new Error(inputCheck.reason);
      err.status = 400;
      err.isPublic = true;
      throw err;
    }

    const problem = await problemRepository.findById(session.problem_id);
    if (!problem) {
      const err = new Error('Associated coding problem not found.');
      err.status = 404;
      err.isPublic = true;
      throw err;
    }

    let executionContext = null;
    if (executionId) {
      const job = await executionRepository.getJobById(executionId);
      if (job && job.userId === userId && job.sessionId === sessionId) {
        const failing = Array.isArray(job.results)
          ? job.results.find((r) => !r.passed && r.visibility === 'public')
          : null;
        executionContext = {
          verdict: job.verdict,
          passedTests: job.passedTests,
          totalTests: job.totalTests,
          failingTest: failing
            ? {
                input: failing.input,
                expected: failing.expected,
                actual: failing.actual,
                stderr: failing.stderr,
              }
            : null,
        };
      }
    } else if (submissionId) {
      const sub = await submissionRepository.getSubmissionById(submissionId);
      if (sub && sub.userId === userId && sub.sessionId === sessionId) {
        const publicList = typeof sub.publicResults === 'string'
          ? JSON.parse(sub.publicResults)
          : sub.publicResults;
        const failing = Array.isArray(publicList)
          ? publicList.find((r) => !r.passed && r.visibility === 'public')
          : null;
        executionContext = {
          verdict: sub.verdict,
          passedTests: sub.passedTests,
          totalTests: sub.totalTests,
          failingTest: failing
            ? {
                input: failing.input,
                expected: failing.expected,
                actual: failing.actual,
                stderr: failing.stderr,
              }
            : null,
        };
      }
    }

    const recentHistory = await tutorRepository.getHistoryBySessionId(sessionId, 6);

    const { systemInstruction, userContent } = buildTutorPrompt({
      problem,
      code,
      message,
      hintLevel,
      mode,
      history: recentHistory,
      executionContext,
    });

    let tutorPayload = null;
    let responseSource = 'gemini';
    let modelName = null;
    let guardrailStatus = 'passed';
    let inputTokens = null;
    let outputTokens = null;
    let latencyMs = null;

    const geminiResult = await geminiService.generateStructuredHint({
      systemInstruction,
      userContent,
    });

    if (geminiResult.success && geminiResult.data) {
      modelName = geminiResult.modelName;
      latencyMs = geminiResult.latencyMs;
      inputTokens = geminiResult.inputTokens;
      outputTokens = geminiResult.outputTokens;

      const outputCheck = guardrailService.validateOutput(geminiResult.data, hintLevel);
      if (outputCheck.safe) {
        tutorPayload = outputCheck.sanitizedData;
      } else {
        guardrailStatus = 'flagged_and_fallback';
        tutorPayload = guardrailService.getCuratedFallback({ problem, hintLevel, mode });
        responseSource = 'curated_fallback';
      }
    } else {
      guardrailStatus = 'provider_fallback';
      tutorPayload = guardrailService.getCuratedFallback({ problem, hintLevel, mode });
      responseSource = 'curated_fallback';
    }

    const saved = await tutorRepository.saveInteraction({
      sessionId,
      requestId,
      mode,
      hintLevel,
      studentMessage: message || null,
      codeSnapshot: code.slice(0, 5000),
      response: tutorPayload,
      responseSource,
      modelName,
      inputTokens,
      outputTokens,
      latencyMs,
      guardrailStatus,
    });

    const nextLevel = Math.min(3, Math.max(highestUnlocked, hintLevel + 1));
    const updatedState = await tutorRepository.upsertSessionState(
      sessionId,
      nextLevel,
      (sessionState.hints_requested_count || 0) + 1
    );

    await statisticsRepository.incrementHintsUsed(userId);

    await activityRepository.logActivity(userId, 'hint_requested', {
      problemId: session.problem_id,
      hintLevel,
      mode,
      source: responseSource,
    });

    return {
      id: saved.id,
      mode,
      hintLevel,
      hint: tutorPayload.hint,
      guidingQuestion: tutorPayload.guidingQuestion || null,
      concepts: tutorPayload.concepts || [],
      nextAction: tutorPayload.nextAction,
      suspectedIssue: tutorPayload.suspectedIssue || null,
      highestUnlockedLevel: updatedState.highest_unlocked_level,
      source: responseSource,
      createdAt: saved.created_at,
    };
  }

  async getSessionHistory(sessionIdOrOpts, possibleUserId) {
    const sessionId = typeof sessionIdOrOpts === 'object' ? sessionIdOrOpts.sessionId : sessionIdOrOpts;
    const userId = typeof sessionIdOrOpts === 'object' ? sessionIdOrOpts.userId : possibleUserId;
    const session = await sessionRepository.findById(sessionId);
    if (!session) {
      const err = new Error('Practice session not found.');
      err.status = 404;
      err.isPublic = true;
      throw err;
    }

    if (session.user_id !== userId) {
      const err = new Error('Access denied. This session belongs to another student.');
      err.status = 403;
      err.isPublic = true;
      throw err;
    }

    const interactions = await tutorRepository.getHistoryBySessionId(sessionId, 50);
    const state = await tutorRepository.findSessionState(sessionId);

    const mapped = interactions.map((item) => {
      const resp = typeof item.response === 'string'
        ? JSON.parse(item.response)
        : item.response;
      return {
        id: item.id,
        hintLevel: item.hint_level,
        mode: item.mode,
        studentMessage: item.student_message,
        hint: resp?.hint,
        guidingQuestion: resp?.guidingQuestion,
        concepts: resp?.concepts || [],
        nextAction: resp?.nextAction,
        suspectedIssue: resp?.suspectedIssue || null,
        source: item.response_source,
        createdAt: item.created_at,
      };
    });

    return {
      sessionId,
      highestUnlockedLevel: state?.highest_unlocked_level || 1,
      totalHintsUsed: state?.hints_requested_count || 0,
      history: mapped,
      interactions: mapped,
    };
  }
}

export const tutorService = new TutorService();
