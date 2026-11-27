import { tutorRepository } from '../repositories/tutor.repository.js';
import { sessionRepository } from '../repositories/session.repository.js';
import { problemRepository } from '../repositories/problem.repository.js';
import { activityRepository } from '../repositories/activity.repository.js';
import { statisticsRepository } from '../repositories/statistics.repository.js';
import { geminiService } from './gemini.service.js';
import { guardrailService } from './guardrail.service.js';
import { buildTutorPrompt } from '../utils/promptBuilder.js';

export class TutorService {
  async requestHint({ userId, sessionId, message = '', code = '', hintLevel = 1, mode = 'socratic', requestId }) {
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

    const recentHistory = await tutorRepository.getHistoryBySessionId(sessionId, 6);

    const { systemInstruction, userContent } = buildTutorPrompt({
      problem,
      code,
      message,
      hintLevel,
      mode,
      history: recentHistory,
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
      promptVersion: '1.0',
      guardrailStatus,
      inputTokens,
      outputTokens,
      latencyMs,
    });

    let nextHighest = highestUnlocked;
    if (hintLevel === highestUnlocked && highestUnlocked < 3) {
      nextHighest = highestUnlocked + 1;
    }

    const updatedState = await tutorRepository.upsertSessionState(
      sessionId,
      nextHighest,
      (sessionState.total_hints || 0) + 1
    );

    await statisticsRepository.incrementHintsUsed(userId);

    await activityRepository.logActivity(userId, 'tutor_hint_requested', {
      problemSlug: problem.slug,
      hintLevel,
      mode,
      source: responseSource,
      interactionId: saved.id,
    });

    return {
      id: saved.id,
      mode: saved.mode,
      hintLevel: saved.hint_level,
      hint: tutorPayload.hint,
      guidingQuestion: tutorPayload.guidingQuestion,
      concepts: tutorPayload.concepts || [],
      nextAction: tutorPayload.nextAction,
      suspectedIssue: tutorPayload.suspectedIssue || null,
      highestUnlockedLevel: updatedState.highest_unlocked_level,
      source: responseSource,
      createdAt: saved.created_at,
    };
  }

  async getSessionHistory({ userId, sessionId }) {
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

    const [interactions, state] = await Promise.all([
      tutorRepository.getHistoryBySessionId(sessionId, 50),
      tutorRepository.findSessionState(sessionId),
    ]);

    const formatted = interactions.map((i) => {
      const parsedResp = typeof i.response === 'string' ? JSON.parse(i.response) : i.response;
      return {
        id: i.id,
        mode: i.mode,
        hintLevel: i.hint_level,
        studentMessage: i.student_message,
        hint: parsedResp.hint,
        guidingQuestion: parsedResp.guidingQuestion,
        concepts: parsedResp.concepts || [],
        nextAction: parsedResp.nextAction,
        suspectedIssue: parsedResp.suspectedIssue,
        source: i.response_source,
        createdAt: i.created_at,
      };
    });

    return {
      sessionId,
      highestUnlockedLevel: state?.highest_unlocked_level || 1,
      totalHints: state?.total_hints || formatted.length,
      history: formatted,
    };
  }
}

export const tutorService = new TutorService();
