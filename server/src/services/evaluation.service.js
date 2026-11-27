import { submissionRepository } from '../repositories/submission.repository.js';
import { sessionRepository } from '../repositories/session.repository.js';
import { problemRepository } from '../repositories/problem.repository.js';
import { testCaseRepository } from '../repositories/testCase.repository.js';
import { executionService } from './execution.service.js';
import { progressService } from './progress.service.js';

export class EvaluationService {
  constructor(
    subRepo = submissionRepository,
    sessRepo = sessionRepository,
    probRepo = problemRepository,
    tcRepo = testCaseRepository,
    execService = executionService,
    progService = progressService
  ) {
    this.submissionRepository = subRepo;
    this.sessionRepository = sessRepo;
    this.problemRepository = probRepo;
    this.testCaseRepository = tcRepo;
    this.executionService = execService;
    this.progressService = progService;
  }

  async submitSolution({ userId, sessionId, code, language = 'python', requestId }) {
    const existing = await this.submissionRepository.getSubmissionByRequestId(requestId);
    if (existing) {
      return existing;
    }

    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      const err = new Error('Practice session not found.');
      err.status = 404;
      throw err;
    }

    if (session.user_id !== userId) {
      const err = new Error('Access denied. This session belongs to another student.');
      err.status = 403;
      throw err;
    }

    const problem = await this.problemRepository.findById(session.problem_id);
    if (!problem) {
      const err = new Error('Problem not found.');
      err.status = 404;
      throw err;
    }

    const testCases = await this.testCaseRepository.getAllTestCasesByProblemId(problem.id);
    if (testCases.length === 0) {
      const err = new Error('No test cases configured for this problem.');
      err.status = 400;
      throw err;
    }

    const submission = await this.submissionRepository.createSubmission({
      sessionId,
      userId,
      problemId: problem.id,
      requestId,
      codeSnapshot: code,
      language,
    });

    const publicResults = [];
    let passedCount = 0;
    let totalRuntime = 0;
    let maxMemory = 0;
    let finalVerdict = 'Accepted';
    let firstFailingErrorMessage = null;

    for (const tc of testCases) {
      const res = await this.executionService.executeSingleTestCase({
        userCode: code,
        functionName: problem.function_name || 'solution',
        testCase: tc,
      });

      if (res.passed) {
        passedCount++;
      } else {
        if (finalVerdict === 'Accepted') {
          finalVerdict = res.verdict;
          firstFailingErrorMessage = res.stderr || null;
        }
      }

      if (res.runtimeMs) totalRuntime += res.runtimeMs;
      if (res.memoryKb && res.memoryKb > maxMemory) maxMemory = res.memoryKb;

      if (tc.visibility === 'public') {
        publicResults.push({
          testCaseId: tc.id,
          visibility: 'public',
          passed: res.passed,
          input: res.input,
          expected: res.expected,
          actual: res.actual,
          stdout: res.stdout,
          stderr: res.stderr,
          verdict: res.verdict,
          runtimeMs: res.runtimeMs,
          memoryKb: res.memoryKb,
        });
      } else {
        publicResults.push({
          testCaseId: tc.id,
          visibility: 'hidden',
          passed: res.passed,
          verdict: res.verdict,
          runtimeMs: res.runtimeMs,
          memoryKb: res.memoryKb,
        });
      }
    }

    const updated = await this.submissionRepository.updateSubmission(submission.id, {
      status: 'completed',
      verdict: finalVerdict,
      passedTests: passedCount,
      totalTests: testCases.length,
      runtimeMs: totalRuntime,
      memoryKb: maxMemory,
      publicResults,
      errorMessage: firstFailingErrorMessage,
    });

    if (finalVerdict === 'Accepted') {
      await this.progressService.recordAccepted({
        userId,
        problemId: problem.id,
        sessionId,
      });
    } else {
      await this.progressService.recordAttempt({
        userId,
        problemId: problem.id,
      });
    }

    return updated;
  }

  async getSubmissionById(submissionId, userId) {
    const sub = await this.submissionRepository.getSubmissionById(submissionId);
    if (!sub) {
      const err = new Error('Submission not found.');
      err.status = 404;
      throw err;
    }

    if (sub.userId !== userId) {
      const err = new Error('Access denied.');
      err.status = 403;
      throw err;
    }

    return sub;
  }

  async getSubmissionsBySession(sessionId, userId, limit = 20, offset = 0) {
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      const err = new Error('Practice session not found.');
      err.status = 404;
      throw err;
    }

    if (session.user_id !== userId) {
      const err = new Error('Access denied.');
      err.status = 403;
      throw err;
    }

    return this.submissionRepository.getSubmissionsBySession(sessionId, limit, offset);
  }

  async getSubmissionsByProblem(userId, problemId, limit = 20, offset = 0) {
    return this.submissionRepository.getSubmissionsByProblem(userId, problemId, limit, offset);
  }
}

export const evaluationService = new EvaluationService();
