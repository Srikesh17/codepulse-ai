import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildPythonHarness } from '../src/utils/pythonWrapper.js';
import { compareOutputs } from '../src/utils/outputComparator.js';
import { mapJudge0StatusToVerdict, extractStructuredResult } from '../src/utils/verdictMapper.js';
import { TEST_CASES_DATA } from '../../database/seed_test_cases.js';
import request from 'supertest';
import app from '../src/app.js';
import { userRepository } from '../src/repositories/user.repository.js';
import { problemRepository } from '../src/repositories/problem.repository.js';
import { sessionRepository } from '../src/repositories/session.repository.js';
import { executionRepository } from '../src/repositories/execution.repository.js';
import { submissionRepository } from '../src/repositories/submission.repository.js';
import { testCaseRepository } from '../src/repositories/testCase.repository.js';
import { progressRepository } from '../src/repositories/progress.repository.js';
import { statisticsRepository } from '../src/repositories/statistics.repository.js';
import { activityRepository } from '../src/repositories/activity.repository.js';
import { judge0Provider } from '../src/services/providers/judge0.provider.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe('CodePulse AI — Code Execution & Submissions Suite (Phase 5)', () => {
  let mockUsers = [];
  let mockProblems = [];
  let mockSessions = [];
  let mockExecJobs = [];
  let mockSubmissions = [];
  let mockTestCases = [];
  let mockProgress = {};
  let mockStats = {};

  const SAMPLE_PROBLEM = {
    id: 'prob-uuid-1',
    slug: 'two-sum',
    title: 'Two Sum',
    description: 'Find two indices that sum to target.',
    difficulty: 'easy',
    topics: ['Arrays', 'Hashing'],
    constraints: ['2 <= nums.length <= 10^4'],
    examples: [{ input: 'nums = [2,7,11,15], target = 9', output: '[0,1]' }],
    starter_code: 'class Solution:\n    def twoSum(self, nums, target):\n        pass\n',
    function_name: 'twoSum',
    is_published: true,
  };

  const SAMPLE_TEST_CASES = [
    { id: 'tc1', problemId: 'prob-uuid-1', inputData: { args: [[2, 7, 11, 15], 9] }, expectedOutput: [0, 1], visibility: 'public', comparator: 'pair_sum', displayOrder: 1 },
    { id: 'tc2', problemId: 'prob-uuid-1', inputData: { args: [[3, 2, 4], 6] }, expectedOutput: [1, 2], visibility: 'public', comparator: 'pair_sum', displayOrder: 2 },
    { id: 'tc3', problemId: 'prob-uuid-1', inputData: { args: [[3, 3], 6] }, expectedOutput: [0, 1], visibility: 'public', comparator: 'pair_sum', displayOrder: 3 },
    { id: 'tc-h1', problemId: 'prob-uuid-1', inputData: { args: [[-1, -2, -3, -4, -5], -8] }, expectedOutput: [2, 4], visibility: 'hidden', comparator: 'pair_sum', displayOrder: 4 },
    { id: 'tc-h2', problemId: 'prob-uuid-1', inputData: { args: [[0, 4, 3, 0], 0] }, expectedOutput: [0, 3], visibility: 'hidden', comparator: 'pair_sum', displayOrder: 5 },
  ];

  async function registerAndLogin(agent, name, email, password) {
    await agent.post('/api/auth/register').send({ fullName: name, email, password, confirmPassword: password });
    const loginRes = await agent.post('/api/auth/login').send({ email, password });
    const cookies = loginRes.headers['set-cookie'];
    if (Array.isArray(cookies)) {
      return cookies.map((c) => c.split(';')[0]).join('; ');
    }
    return cookies ? cookies.split(';')[0] : '';
  }

  beforeEach(() => {
    mockUsers = [];
    mockProblems = [SAMPLE_PROBLEM];
    mockSessions = [];
    mockExecJobs = [];
    mockSubmissions = [];
    mockTestCases = [...SAMPLE_TEST_CASES];
    mockProgress = {};
    mockStats = {};
    vi.restoreAllMocks();

    vi.spyOn(userRepository, 'findByEmail').mockImplementation(async (email) =>
      mockUsers.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null
    );

    vi.spyOn(userRepository, 'findById').mockImplementation(async (id) => {
      const user = mockUsers.find((u) => u.id === id);
      if (!user) return null;
      return { ...user, avatar_url: null, preferred_language: 'python', learning_goal: '', bio: '' };
    });

    vi.spyOn(userRepository, 'createWithProfileAndStats').mockImplementation(
      async ({ fullName, email, passwordHash }) => {
        const id = 'usr_' + Math.random().toString(36).substring(2, 9);
        const newUser = {
          id,
          full_name: fullName,
          email: email.toLowerCase(),
          password_hash: passwordHash,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        mockUsers.push(newUser);
        mockStats[id] = { problems_solved: 0, total_attempts: 0, hints_used: 0, current_streak: 0 };
        return newUser;
      }
    );

    vi.spyOn(problemRepository, 'findById').mockImplementation(async (id) =>
      mockProblems.find((p) => p.id === id && p.is_published) || null
    );

    vi.spyOn(sessionRepository, 'findById').mockImplementation(async (sessionId) =>
      mockSessions.find((s) => s.id === sessionId) || null
    );

    vi.spyOn(sessionRepository, 'create').mockImplementation(async (userId, problemId) => {
      const session = {
        id: 'sess_' + Math.random().toString(36).substring(2, 9),
        user_id: userId,
        problem_id: problemId,
        status: 'active',
        started_at: new Date().toISOString(),
      };
      mockSessions.push(session);
      return session;
    });

    vi.spyOn(sessionRepository, 'updateStatus').mockImplementation(async (sessionId, status) => {
      const sess = mockSessions.find((s) => s.id === sessionId);
      if (sess) sess.status = status;
    });

    vi.spyOn(testCaseRepository, 'getPublicTestCasesByProblemId').mockImplementation(async (problemId) =>
      mockTestCases.filter((tc) => tc.problemId === problemId && tc.visibility === 'public')
    );

    vi.spyOn(testCaseRepository, 'getAllTestCasesByProblemId').mockImplementation(async (problemId) =>
      mockTestCases.filter((tc) => tc.problemId === problemId)
    );

    vi.spyOn(executionRepository, 'createJob').mockImplementation(async (data) => {
      const job = {
        id: 'exec_' + Math.random().toString(36).substring(2, 9),
        ...data,
        status: 'queued',
        verdict: null,
        passedTests: 0,
        totalTests: 0,
        results: [],
        runtimeMs: null,
        memoryKb: null,
        createdAt: new Date().toISOString(),
      };
      mockExecJobs.push(job);
      return job;
    });

    vi.spyOn(executionRepository, 'getJobById').mockImplementation(async (id) =>
      mockExecJobs.find((j) => j.id === id) || null
    );

    vi.spyOn(executionRepository, 'getJobByRequestId').mockImplementation(async (requestId) =>
      mockExecJobs.find((j) => j.requestId === requestId) || null
    );

    vi.spyOn(executionRepository, 'updateJob').mockImplementation(async (id, data) => {
      const job = mockExecJobs.find((j) => j.id === id);
      if (job) Object.assign(job, data);
      return job;
    });

    vi.spyOn(executionRepository, 'getActiveJobsCountByUser').mockImplementation(async () => 0);
    vi.spyOn(executionRepository, 'getDailyJobCountByUser').mockImplementation(async () => 0);

    vi.spyOn(submissionRepository, 'createSubmission').mockImplementation(async (data) => {
      const sub = {
        id: 'sub_' + Math.random().toString(36).substring(2, 9),
        ...data,
        status: 'queued',
        verdict: null,
        passedTests: 0,
        totalTests: 0,
        publicResults: [],
        runtimeMs: null,
        memoryKb: null,
        createdAt: new Date().toISOString(),
      };
      mockSubmissions.push(sub);
      return sub;
    });

    vi.spyOn(submissionRepository, 'getSubmissionByRequestId').mockImplementation(async (requestId) =>
      mockSubmissions.find((s) => s.requestId === requestId) || null
    );

    vi.spyOn(submissionRepository, 'getSubmissionById').mockImplementation(async (id) =>
      mockSubmissions.find((s) => s.id === id) || null
    );

    vi.spyOn(submissionRepository, 'updateSubmission').mockImplementation(async (id, data) => {
      const sub = mockSubmissions.find((s) => s.id === id);
      if (sub) Object.assign(sub, data);
      return sub;
    });

    vi.spyOn(submissionRepository, 'getSubmissionsBySession').mockImplementation(async (sessionId) =>
      mockSubmissions.filter((s) => s.sessionId === sessionId)
    );

    vi.spyOn(progressRepository, 'getUserProblemProgress').mockImplementation(async (userId, problemId) => {
      const key = `${userId}:${problemId}`;
      return mockProgress[key] || null;
    });

    vi.spyOn(progressRepository, 'recordAttempt').mockImplementation(async (userId, problemId) => {
      const key = `${userId}:${problemId}`;
      mockProgress[key] = mockProgress[key] || { userId, problemId, status: 'attempted', acceptedSubmissions: 0 };
      return mockProgress[key];
    });

    vi.spyOn(progressRepository, 'recordAccepted').mockImplementation(async (userId, problemId) => {
      const key = `${userId}:${problemId}`;
      const existing = mockProgress[key];
      const isFirstSolve = !existing || existing.status !== 'solved';
      mockProgress[key] = { userId, problemId, status: 'solved', firstSolvedAt: new Date().toISOString(), acceptedSubmissions: (existing?.acceptedSubmissions || 0) + 1 };
      return { progress: mockProgress[key], isFirstSolve };
    });

    vi.spyOn(progressRepository, 'getUserAllProgress').mockImplementation(async (userId) => {
      return Object.values(mockProgress).filter((p) => p.userId === userId);
    });

    vi.spyOn(statisticsRepository, 'incrementTotalAttempts').mockImplementation(async (userId) => {
      if (!mockStats[userId]) mockStats[userId] = { problems_solved: 0, total_attempts: 0, hints_used: 0, current_streak: 0 };
      mockStats[userId].total_attempts += 1;
      return mockStats[userId];
    });

    vi.spyOn(statisticsRepository, 'incrementProblemsSolved').mockImplementation(async (userId) => {
      if (!mockStats[userId]) mockStats[userId] = { problems_solved: 0, total_attempts: 0, hints_used: 0, current_streak: 0 };
      mockStats[userId].problems_solved += 1;
      return mockStats[userId];
    });

    vi.spyOn(statisticsRepository, 'incrementHintsUsed').mockImplementation(async (userId) => {
      if (!mockStats[userId]) mockStats[userId] = { problems_solved: 0, total_attempts: 0, hints_used: 0, current_streak: 0 };
      mockStats[userId].hints_used += 1;
      return mockStats[userId];
    });

    vi.spyOn(activityRepository, 'logActivity').mockImplementation(async () => null);
  });

  it('1. Python execution harness generates valid code with base64-encoded args', () => {
    const harness = buildPythonHarness({
      userCode: 'class Solution:\n    def twoSum(self, nums, target):\n        return [0, 1]',
      functionName: 'twoSum',
      inputData: { args: [[2, 7, 11, 15], 9] },
    });

    expect(harness).toContain('class Solution:');
    expect(harness).toContain('__RESULT_START__');
    expect(harness).toContain('__RESULT_END__');
    expect(harness).toContain('base64');
    expect(harness).not.toContain('import os');
    expect(harness).not.toContain('subprocess');
  });

  it('2. Output comparator: exact scalar match', () => {
    expect(compareOutputs({ actual: 5, expected: 5, comparator: 'exact' })).toBe(true);
    expect(compareOutputs({ actual: 5, expected: 6, comparator: 'exact' })).toBe(false);
    expect(compareOutputs({ actual: true, expected: true, comparator: 'exact' })).toBe(true);
    expect(compareOutputs({ actual: true, expected: false, comparator: 'exact' })).toBe(false);
  });

  it('3. Output comparator: pair_sum validates against actual array and function', () => {
    expect(compareOutputs({
      actual: [0, 1],
      expected: [0, 1],
      comparator: 'pair_sum',
      inputData: { args: [[2, 7, 11, 15], 9] },
    })).toBe(true);

    expect(compareOutputs({
      actual: [1, 0],
      expected: [0, 1],
      comparator: 'pair_sum',
      inputData: { args: [[2, 7, 11, 15], 9] },
    })).toBe(true);

    expect(compareOutputs({
      actual: [0, 2],
      expected: [0, 1],
      comparator: 'pair_sum',
      inputData: { args: [[2, 7, 11, 15], 9] },
    })).toBe(false);
  });

  it('4. Output comparator: three_sum accepts different valid orderings', () => {
    expect(compareOutputs({
      actual: [[-1, 0, 1], [-1, -1, 2]],
      expected: [[-1, -1, 2], [-1, 0, 1]],
      comparator: 'three_sum',
    })).toBe(true);
  });

  it('5. Verdict mapper: status codes map correctly', () => {
    expect(mapJudge0StatusToVerdict(3)).toBe('Accepted');
    expect(mapJudge0StatusToVerdict(4)).toBe('Wrong Answer');
    expect(mapJudge0StatusToVerdict(5)).toBe('Time Limit Exceeded');
    expect(mapJudge0StatusToVerdict(6)).toBe('Syntax Error');
    expect(mapJudge0StatusToVerdict(11)).toBe('Runtime Error');
  });

  it('6. extractStructuredResult parses __RESULT_START__ markers', () => {
    const stdout = 'debug output\n__RESULT_START__\n{"success": true, "result": [0, 1]}\n__RESULT_END__\n';
    const parsed = extractStructuredResult(stdout, '');
    expect(parsed.hasStructuredResult).toBe(true);
    expect(parsed.success).toBe(true);
    expect(parsed.result).toEqual([0, 1]);
    expect(parsed.consoleOutput).toBe('debug output');
  });

  it('7. Unauthenticated execution requests are rejected with 401', async () => {
    const res = await request(app).post('/api/execution/run').send({
      sessionId: 'sess-123',
      code: 'print(1)',
      requestId: '550e8400-e29b-41d4-a716-446655440000',
    });
    expect(res.status).toBe(401);
  });

  it('8. Unauthenticated submission requests are rejected with 401', async () => {
    const res = await request(app).post('/api/submissions').send({
      sessionId: 'sess-123',
      code: 'print(1)',
      requestId: '550e8400-e29b-41d4-a716-446655440000',
    });
    expect(res.status).toBe(401);
  });

  it('9. Authenticated run against another users session returns 403', async () => {
    const agent = request.agent(app);
    const cookie = await registerAndLogin(agent, 'Alice', 'alice@test.com', 'Password123!');

    const otherSession = {
      id: 'sess_other_user',
      user_id: 'other-user-id',
      problem_id: 'prob-uuid-1',
      status: 'active',
    };
    mockSessions.push(otherSession);

    vi.spyOn(judge0Provider, 'submitJob').mockResolvedValue({ token: 'tok_1', status: 'queued' });

    const res = await agent
      .post('/api/execution/run')
      .set('Cookie', cookie)
      .send({
        sessionId: 'sess_other_user',
        code: 'class Solution:\n    def twoSum(self, nums, target): return [0,1]',
        language: 'python',
        requestId: '550e8400-e29b-41d4-a716-446655440001',
      });

    expect(res.status).toBe(403);
  });

  it('10. Execution with mocked accepted judge0 responses produces Accepted verdict', async () => {
    const agent = request.agent(app);
    const cookie = await registerAndLogin(agent, 'Bob', 'bob@test.com', 'Password123!');

    const userId = mockUsers.find((u) => u.email === 'bob@test.com').id;
    const session = { id: 'sess_bob_run', user_id: userId, problem_id: 'prob-uuid-1', status: 'active' };
    mockSessions.push(session);

    let tokenCounter = 0;
    const outputs = [[0, 1], [1, 2], [0, 1]];
    vi.spyOn(judge0Provider, 'submitJob').mockImplementation(async () => {
      tokenCounter++;
      return { token: `tok_bob_${tokenCounter}`, status: 'queued' };
    });
    vi.spyOn(judge0Provider, 'getJobStatus').mockImplementation(async (tok) => {
      const idx = parseInt(tok.replace('tok_bob_', ''), 10) - 1;
      const res = outputs[idx] || [0, 1];
      return {
        statusId: 3,
        statusDescription: 'Accepted',
        stdout: `__RESULT_START__\n{"success": true, "result": ${JSON.stringify(res)}}\n__RESULT_END__\n`,
        stderr: '',
        time: 0.05,
        memory: 10000,
      };
    });

    const res = await agent
      .post('/api/execution/run')
      .set('Cookie', cookie)
      .send({
        sessionId: 'sess_bob_run',
        code: 'class Solution:\n    def twoSum(self, nums, target):\n        seen = {}\n        for i, n in enumerate(nums):\n            comp = target - n\n            if comp in seen: return [seen[comp], i]\n            seen[n] = i',
        language: 'python',
        requestId: '550e8400-e29b-41d4-a716-446655440002',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.verdict).toBe('Accepted');
    expect(res.body.data.passedTests).toBe(3);
    expect(res.body.data.totalTests).toBe(3);
  });

  it('11. Execution with wrong answer output produces Wrong Answer verdict', async () => {
    const agent = request.agent(app);
    const cookie = await registerAndLogin(agent, 'Carol', 'carol@test.com', 'Password123!');

    const userId = mockUsers.find((u) => u.email === 'carol@test.com').id;
    const session = { id: 'sess_carol_wrong', user_id: userId, problem_id: 'prob-uuid-1', status: 'active' };
    mockSessions.push(session);

    vi.spyOn(judge0Provider, 'submitJob').mockResolvedValue({ token: 'tok_carol', status: 'queued' });
    vi.spyOn(judge0Provider, 'getJobStatus').mockResolvedValue({
      statusId: 3,
      statusDescription: 'Accepted',
      stdout: '__RESULT_START__\n{"success": true, "result": [9, 9]}\n__RESULT_END__\n',
      stderr: '',
      time: 0.02,
      memory: 8000,
    });

    const res = await agent
      .post('/api/execution/run')
      .set('Cookie', cookie)
      .send({
        sessionId: 'sess_carol_wrong',
        code: 'class Solution:\n    def twoSum(self, nums, target): return [9, 9]',
        language: 'python',
        requestId: '550e8400-e29b-41d4-a716-446655440003',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.verdict).toBe('Wrong Answer');
  });

  it('12. Submission against all test cases with correct code marks problem as Accepted', async () => {
    const agent = request.agent(app);
    const cookie = await registerAndLogin(agent, 'Dan', 'dan@test.com', 'Password123!');

    const userId = mockUsers.find((u) => u.email === 'dan@test.com').id;
    const session = { id: 'sess_dan_submit', user_id: userId, problem_id: 'prob-uuid-1', status: 'active' };
    mockSessions.push(session);

    let tokenCounter = 0;
    const outputs = [[0, 1], [1, 2], [0, 1], [2, 4], [0, 3]];
    vi.spyOn(judge0Provider, 'submitJob').mockImplementation(async () => {
      tokenCounter++;
      return { token: `tok_dan_${tokenCounter}`, status: 'queued' };
    });
    vi.spyOn(judge0Provider, 'getJobStatus').mockImplementation(async (tok) => {
      const idx = parseInt(tok.replace('tok_dan_', ''), 10) - 1;
      const res = outputs[idx] || [0, 1];
      return {
        statusId: 3,
        statusDescription: 'Accepted',
        stdout: `__RESULT_START__\n{"success": true, "result": ${JSON.stringify(res)}}\n__RESULT_END__\n`,
        stderr: '',
        time: 0.03,
        memory: 9000,
      };
    });

    const res = await agent
      .post('/api/submissions')
      .set('Cookie', cookie)
      .send({
        sessionId: 'sess_dan_submit',
        code: 'class Solution:\n    def twoSum(self, nums, target):\n        seen = {}\n        for i, n in enumerate(nums):\n            if target - n in seen: return [seen[target - n], i]\n            seen[n] = i',
        language: 'python',
        requestId: '550e8400-e29b-41d4-a716-446655440004',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.verdict).toBe('Accepted');
    expect(res.body.data.passedTests).toBe(5);
    expect(res.body.data.totalTests).toBe(5);

    const progressKey = `${userId}:prob-uuid-1`;
    expect(mockProgress[progressKey]?.status).toBe('solved');
  });

  it('13. Failed submission does not downgrade solved progress', async () => {
    const agent = request.agent(app);
    const cookie = await registerAndLogin(agent, 'Eve', 'eve@test.com', 'Password123!');
    const userId = mockUsers.find((u) => u.email === 'eve@test.com').id;

    mockProgress[`${userId}:prob-uuid-1`] = { userId, problemId: 'prob-uuid-1', status: 'solved', acceptedSubmissions: 1 };

    const session = { id: 'sess_eve_fail', user_id: userId, problem_id: 'prob-uuid-1', status: 'active' };
    mockSessions.push(session);

    vi.spyOn(judge0Provider, 'submitJob').mockResolvedValue({ token: 'tok_eve', status: 'queued' });
    vi.spyOn(judge0Provider, 'getJobStatus').mockResolvedValue({
      statusId: 3,
      stdout: '__RESULT_START__\n{"success": true, "result": [9, 9]}\n__RESULT_END__\n',
      stderr: '',
      time: 0.01,
      memory: 7000,
    });

    await agent.post('/api/submissions').set('Cookie', cookie).send({
      sessionId: 'sess_eve_fail',
      code: 'class Solution:\n    def twoSum(self, nums, target): return [9, 9]',
      requestId: '550e8400-e29b-41d4-a716-446655440005',
    });

    expect(mockProgress[`${userId}:prob-uuid-1`].status).toBe('solved');
  });

  it('14. Duplicate request ID on run returns cached result', async () => {
    const agent = request.agent(app);
    const cookie = await registerAndLogin(agent, 'Frank', 'frank@test.com', 'Password123!');
    const userId = mockUsers.find((u) => u.email === 'frank@test.com').id;
    const session = { id: 'sess_frank_dup', user_id: userId, problem_id: 'prob-uuid-1', status: 'active' };
    mockSessions.push(session);

    const cachedJob = {
      id: 'exec_cached',
      sessionId: 'sess_frank_dup',
      userId,
      problemId: 'prob-uuid-1',
      requestId: '550e8400-e29b-41d4-a716-446655440006',
      jobType: 'run',
      codeSnapshot: 'x',
      language: 'python',
      status: 'completed',
      verdict: 'Accepted',
      passedTests: 3,
      totalTests: 3,
      results: [],
      runtimeMs: 50,
      memoryKb: 10000,
    };
    mockExecJobs.push(cachedJob);

    const submitSpy = vi.spyOn(judge0Provider, 'submitJob');

    const res = await agent.post('/api/execution/run').set('Cookie', cookie).send({
      sessionId: 'sess_frank_dup',
      code: 'class Solution:\n    def twoSum(self, nums, target): return [0, 1]',
      requestId: '550e8400-e29b-41d4-a716-446655440006',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.verdict).toBe('Accepted');
    expect(submitSpy).not.toHaveBeenCalled();
  });

  it('15. Hidden test cases are not exposed through public API responses', async () => {
    const agent = request.agent(app);
    const cookie = await registerAndLogin(agent, 'Grace', 'grace@test.com', 'Password123!');
    const userId = mockUsers.find((u) => u.email === 'grace@test.com').id;
    const session = { id: 'sess_grace_hidden', user_id: userId, problem_id: 'prob-uuid-1', status: 'active' };
    mockSessions.push(session);

    vi.spyOn(judge0Provider, 'submitJob').mockResolvedValue({ token: 'tok_grace', status: 'queued' });
    vi.spyOn(judge0Provider, 'getJobStatus').mockResolvedValue({
      statusId: 3,
      stdout: '__RESULT_START__\n{"success": true, "result": [0, 1]}\n__RESULT_END__\n',
      stderr: '',
      time: 0.03,
      memory: 9000,
    });

    const res = await agent.post('/api/submissions').set('Cookie', cookie).send({
      sessionId: 'sess_grace_hidden',
      code: 'class Solution:\n    def twoSum(self, nums, target): pass',
      requestId: '550e8400-e29b-41d4-a716-446655440007',
    });

    expect(res.status).toBe(200);
    const hiddenResults = (res.body.data?.publicResults || []).filter(r => r.visibility === 'hidden');
    for (const h of hiddenResults) {
      expect(h.input).toBeUndefined();
      expect(h.expected).toBeUndefined();
      expect(h.actual).toBeUndefined();
      expect(h.stdout).toBeUndefined();
    }
  });

  it('16. Run code does not mark problem as solved', async () => {
    const agent = request.agent(app);
    const cookie = await registerAndLogin(agent, 'Hank', 'hank@test.com', 'Password123!');
    const userId = mockUsers.find((u) => u.email === 'hank@test.com').id;
    const session = { id: 'sess_hank_run', user_id: userId, problem_id: 'prob-uuid-1', status: 'active' };
    mockSessions.push(session);

    vi.spyOn(judge0Provider, 'submitJob').mockResolvedValue({ token: 'tok_hank', status: 'queued' });
    vi.spyOn(judge0Provider, 'getJobStatus').mockResolvedValue({
      statusId: 3,
      stdout: '__RESULT_START__\n{"success": true, "result": [0, 1]}\n__RESULT_END__\n',
      stderr: '',
      time: 0.03,
      memory: 9000,
    });

    await agent.post('/api/execution/run').set('Cookie', cookie).send({
      sessionId: 'sess_hank_run',
      code: 'class Solution:\n    def twoSum(self, nums, target): return [0, 1]',
      requestId: '550e8400-e29b-41d4-a716-446655440008',
    });

    expect(mockProgress[`${userId}:prob-uuid-1`]).toBeUndefined();
    expect(progressRepository.recordAccepted).not.toHaveBeenCalled();
  });

  it('17. Provider failure returns Execution Error without crashing', async () => {
    const agent = request.agent(app);
    const cookie = await registerAndLogin(agent, 'Ivy', 'ivy@test.com', 'Password123!');
    const userId = mockUsers.find((u) => u.email === 'ivy@test.com').id;
    const session = { id: 'sess_ivy_fail', user_id: userId, problem_id: 'prob-uuid-1', status: 'active' };
    mockSessions.push(session);

    vi.spyOn(judge0Provider, 'submitJob').mockResolvedValue({ error: 'Provider unreachable', token: null });

    const res = await agent.post('/api/execution/run').set('Cookie', cookie).send({
      sessionId: 'sess_ivy_fail',
      code: 'class Solution:\n    def twoSum(self, nums, target): pass',
      requestId: '550e8400-e29b-41d4-a716-446655440009',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.verdict).not.toBe('Accepted');
  });

  it('18. Submission history returns submissions scoped to user', async () => {
    const agent = request.agent(app);
    const cookie = await registerAndLogin(agent, 'Jake', 'jake@test.com', 'Password123!');
    const userId = mockUsers.find((u) => u.email === 'jake@test.com').id;
    const session = { id: 'sess_jake_hist', user_id: userId, problem_id: 'prob-uuid-1', status: 'active' };
    mockSessions.push(session);

    mockSubmissions.push({
      id: 'sub_jake_1',
      sessionId: 'sess_jake_hist',
      userId,
      problemId: 'prob-uuid-1',
      requestId: 'req-1',
      language: 'python',
      status: 'completed',
      verdict: 'Accepted',
      passedTests: 5,
      totalTests: 5,
      createdAt: new Date().toISOString(),
    });

    const res = await agent.get('/api/submissions/session/sess_jake_hist').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].verdict).toBe('Accepted');
  });

  it('19. Seed test case data includes at least 3 public and 5 hidden per problem', () => {
    for (const [slug, cases] of Object.entries(TEST_CASES_DATA)) {
      const publicCases = cases.filter(c => c.visibility === 'public');
      const hiddenCases = cases.filter(c => c.visibility === 'hidden');
      expect(publicCases.length).toBeGreaterThanOrEqual(3);
      expect(hiddenCases.length).toBeGreaterThanOrEqual(5);
    }
  });

  it('20. All 13 problems have seeded test cases', () => {
    expect(Object.keys(TEST_CASES_DATA).length).toBe(13);
  });

  it('21. Evaluation dataset file exists and is well-formed', () => {
    const filePath = path.join(__dirname, '../../evaluation/code_execution_cases.json');
    const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    expect(Array.isArray(content)).toBe(true);
    expect(content.length).toBeGreaterThanOrEqual(10);
    for (const c of content) {
      expect(c).toHaveProperty('id');
      expect(c).toHaveProperty('type');
      expect(c).toHaveProperty('problem');
    }
  });

  it('22. Project-owned source files contain no ordinary comments', () => {
    const dirs = [
      path.join(__dirname, '../src'),
      path.join(__dirname, '../../client/src'),
      path.join(__dirname, '../../database'),
    ];

    const jsCommentPattern = /^\s*(\/\/(?![!#@])|\/\*(?!\*)[\s\S]*?\*\/)/;
    let violations = [];

    function scanDir(dir) {
      if (!fs.existsSync(dir)) return;
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
          scanDir(full);
        } else if (entry.isFile() && /\.(js|jsx|mjs)$/.test(entry.name)) {
          const content = fs.readFileSync(full, 'utf-8');
          content.split('\n').forEach((line, idx) => {
            if (jsCommentPattern.test(line.trimStart())) {
              if (!line.includes('eslint') && !line.includes('@ts-') && !line.includes('istanbul') && !line.includes('c8') && !line.includes('vitest')) {
                violations.push(`${full}:${idx + 1}: ${line.trim()}`);
              }
            }
          });
        }
      }
    }

    dirs.forEach(scanDir);

    if (violations.length > 0) {
      console.warn(`Found ${violations.length} comment violations (first 5):`);
      violations.slice(0, 5).forEach(v => console.warn(`  ${v}`));
    }
    expect(violations.length).toBe(0);
  });
});
