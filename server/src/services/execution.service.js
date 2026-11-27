import { executionConfig } from '../config/execution.js';
import { executionRepository } from '../repositories/execution.repository.js';
import { sessionRepository } from '../repositories/session.repository.js';
import { problemRepository } from '../repositories/problem.repository.js';
import { testCaseRepository } from '../repositories/testCase.repository.js';
import { judge0Provider } from './providers/judge0.provider.js';
import { buildPythonHarness } from '../utils/pythonWrapper.js';
import { compareOutputs } from '../utils/outputComparator.js';
import { extractStructuredResult, mapJudge0StatusToVerdict } from '../utils/verdictMapper.js';

export class ExecutionService {
  constructor(
    execRepo = executionRepository,
    sessRepo = sessionRepository,
    probRepo = problemRepository,
    tcRepo = testCaseRepository,
    provider = judge0Provider
  ) {
    this.executionRepository = execRepo;
    this.sessionRepository = sessRepo;
    this.problemRepository = probRepo;
    this.testCaseRepository = tcRepo;
    this.provider = provider;
  }

  async runPublicTests({ userId, sessionId, code, language = 'python', requestId }) {
    const existing = await this.executionRepository.getJobByRequestId(requestId);
    if (existing) {
      return { executionId: existing.id, status: existing.status, verdict: existing.verdict, passedTests: existing.passedTests, totalTests: existing.totalTests, results: existing.results, runtimeMs: existing.runtimeMs, memoryKb: existing.memoryKb };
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

    const activeCount = await this.executionRepository.getActiveJobsCountByUser(userId);
    if (activeCount >= executionConfig.limits.maxConcurrentJobs) {
      const err = new Error('Maximum concurrent execution jobs reached. Please wait for previous jobs to complete.');
      err.status = 429;
      throw err;
    }

    const dailyCount = await this.executionRepository.getDailyJobCountByUser(userId);
    if (dailyCount >= executionConfig.limits.dailyJobLimit) {
      const err = new Error('Daily execution limit reached. Please try again tomorrow.');
      err.status = 429;
      throw err;
    }

    const problem = await this.problemRepository.findById(session.problem_id);
    if (!problem) {
      const err = new Error('Problem not found.');
      err.status = 404;
      throw err;
    }

    let testCases = await this.testCaseRepository.getPublicTestCasesByProblemId(problem.id);
    if (testCases.length === 0 && Array.isArray(problem.examples)) {
      testCases = problem.examples.map((ex, idx) => ({
        id: `example-${idx + 1}`,
        inputData: { raw: ex.input },
        expectedOutput: ex.output,
        visibility: 'public',
        comparator: 'exact',
        displayOrder: idx + 1,
      }));
    }

    const job = await this.executionRepository.createJob({
      sessionId,
      userId,
      problemId: problem.id,
      requestId,
      jobType: 'run',
      codeSnapshot: code,
      language,
    });

    const results = [];
    let passedCount = 0;
    let totalRuntime = 0;
    let maxMemory = 0;
    let finalVerdict = 'Accepted';

    for (const tc of testCases) {
      const tcResult = await this.executeSingleTestCase({
        userCode: code,
        functionName: problem.function_name || 'solution',
        testCase: tc,
      });

      results.push(tcResult);
      if (tcResult.passed) {
        passedCount++;
      } else if (finalVerdict === 'Accepted') {
        finalVerdict = tcResult.verdict;
      }

      if (tcResult.runtimeMs) totalRuntime += tcResult.runtimeMs;
      if (tcResult.memoryKb && tcResult.memoryKb > maxMemory) maxMemory = tcResult.memoryKb;
    }

    await this.executionRepository.updateJob(job.id, {
      status: 'completed',
      verdict: finalVerdict,
      passedTests: passedCount,
      totalTests: testCases.length,
      results,
      runtimeMs: totalRuntime,
      memoryKb: maxMemory,
    });

    return {
      executionId: job.id,
      status: 'completed',
      verdict: finalVerdict,
      passedTests: passedCount,
      totalTests: testCases.length,
      results,
      runtimeMs: totalRuntime,
      memoryKb: maxMemory,
    };
  }

  async runCustomTest({ userId, sessionId, code, inputArgs, language = 'python', requestId }) {
    const existing = await this.executionRepository.getJobByRequestId(requestId);
    if (existing) {
      return { executionId: existing.id, status: existing.status, verdict: existing.verdict, results: existing.results, runtimeMs: existing.runtimeMs, memoryKb: existing.memoryKb };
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

    const job = await this.executionRepository.createJob({
      sessionId,
      userId,
      problemId: problem.id,
      requestId,
      jobType: 'custom',
      codeSnapshot: code,
      language,
    });

    const customCase = {
      id: 'custom',
      inputData: { args: inputArgs },
      expectedOutput: null,
      visibility: 'public',
      comparator: 'none',
      displayOrder: 1,
    };

    const tcResult = await this.executeSingleTestCase({
      userCode: code,
      functionName: problem.function_name || 'solution',
      testCase: customCase,
    });

    await this.executionRepository.updateJob(job.id, {
      status: 'completed',
      verdict: tcResult.verdict,
      passedTests: 0,
      totalTests: 1,
      results: [tcResult],
      runtimeMs: tcResult.runtimeMs,
      memoryKb: tcResult.memoryKb,
    });

    return {
      executionId: job.id,
      status: 'completed',
      verdict: tcResult.verdict,
      results: [tcResult],
      runtimeMs: tcResult.runtimeMs,
      memoryKb: tcResult.memoryKb,
    };
  }

  async executeSingleTestCase({ userCode, functionName, testCase }) {
    const harness = buildPythonHarness({
      userCode,
      functionName,
      inputData: testCase.inputData,
    });

    const submitRes = await this.provider.submitJob({
      sourceCode: harness,
      cpuLimit: executionConfig.limits.cpuLimitSeconds,
      memoryLimit: executionConfig.limits.memoryLimitKb,
    });

    if (submitRes.error || !submitRes.token) {
      return {
        testCaseId: testCase.id,
        visibility: testCase.visibility,
        passed: false,
        input: testCase.inputData,
        expected: testCase.expectedOutput,
        actual: null,
        stdout: '',
        stderr: submitRes.error || 'Execution provider unavailable',
        verdict: 'Execution Error',
        runtimeMs: null,
        memoryKb: null,
      };
    }

    let status = null;
    const maxPolls = 15;
    for (let i = 0; i < maxPolls; i++) {
      await new Promise(r => setTimeout(r, 600));
      status = await this.provider.getJobStatus(submitRes.token);
      if (status && status.statusId && status.statusId > 2) {
        break;
      }
    }

    if (!status || !status.statusId || status.statusId <= 2) {
      return {
        testCaseId: testCase.id,
        visibility: testCase.visibility,
        passed: false,
        input: testCase.inputData,
        expected: testCase.expectedOutput,
        actual: null,
        stdout: status?.stdout || '',
        stderr: 'Execution timed out waiting for provider response.',
        verdict: 'Time Limit Exceeded',
        runtimeMs: null,
        memoryKb: null,
      };
    }

    const structured = extractStructuredResult(status.stdout, status.stderr);
    let verdict = mapJudge0StatusToVerdict(status.statusId, status.statusDescription);

    if (status.statusId === 3) {
      if (structured.hasStructuredResult) {
        if (!structured.success) {
          verdict = structured.errorType === 'SyntaxError' ? 'Syntax Error' : 'Runtime Error';
        } else if (testCase.expectedOutput !== null) {
          const isCorrect = compareOutputs({
            actual: structured.result,
            expected: testCase.expectedOutput,
            comparator: testCase.comparator,
            inputData: testCase.inputData,
          });
          verdict = isCorrect ? 'Accepted' : 'Wrong Answer';
        }
      } else if (structured.error) {
        verdict = 'Runtime Error';
      }
    }

    const passed = verdict === 'Accepted';

    return {
      testCaseId: testCase.id,
      visibility: testCase.visibility,
      passed,
      input: testCase.visibility === 'public' ? testCase.inputData : undefined,
      expected: testCase.visibility === 'public' ? testCase.expectedOutput : undefined,
      actual: testCase.visibility === 'public' ? (structured.hasStructuredResult ? structured.result : null) : undefined,
      stdout: testCase.visibility === 'public' ? structured.consoleOutput : undefined,
      stderr: testCase.visibility === 'public' ? (structured.error || status.stderr || '') : undefined,
      verdict,
      runtimeMs: status.time || null,
      memoryKb: status.memory || null,
    };
  }

  async getExecutionById(executionId, userId) {
    const job = await this.executionRepository.getJobById(executionId);
    if (!job) {
      const err = new Error('Execution job not found.');
      err.status = 404;
      throw err;
    }

    if (job.userId !== userId) {
      const err = new Error('Access denied.');
      err.status = 403;
      throw err;
    }

    return job;
  }
}

export const executionService = new ExecutionService();
