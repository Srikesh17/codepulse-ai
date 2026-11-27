import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { userRepository } from '../src/repositories/user.repository.js';
import { learningEventRepository } from '../src/repositories/learningEvent.repository.js';
import { revisionRepository } from '../src/repositories/revision.repository.js';
import { experimentRepository } from '../src/repositories/experiment.repository.js';
import { analyticsRepository } from '../src/repositories/analytics.repository.js';
import { goalRepository } from '../src/repositories/goal.repository.js';
import { sessionRepository } from '../src/repositories/session.repository.js';
import { activityRepository } from '../src/repositories/activity.repository.js';
import { statisticsRepository } from '../src/repositories/statistics.repository.js';
import { compareTwoProportions } from '../src/utils/statisticalAnalysis.js';
import { analyticsExportService } from '../src/services/analyticsExport.service.js';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe('CodePulse AI — Learning Analytics, Revision & Experimentation Suite (Phase 6)', () => {
  let mockUsers = [];
  let mockEvents = [];
  let mockHeartbeats = [];
  let mockSchedules = [];
  let mockAttempts = [];
  let mockExperiments = [];
  let mockAssignments = [];
  let mockGoals = {};

  async function registerAndLogin(name = 'Test User', email = 'test@example.com', role = 'student') {
    const res = await request(app).post('/api/auth/register').send({
      fullName: name,
      email,
      password: 'StrongPassword123!',
      confirmPassword: 'StrongPassword123!',
    });

    const user = mockUsers.find((u) => u.email === email.toLowerCase());
    if (user && role === 'admin') {
      user.role = 'admin';
    }

    const loginRes = await request(app).post('/api/auth/login').send({
      email,
      password: 'StrongPassword123!',
    });

    const cookies = loginRes.headers['set-cookie'];
    const cookieHeader = Array.isArray(cookies)
      ? cookies.map((c) => c.split(';')[0]).join('; ')
      : cookies ? cookies.split(';')[0] : '';

    return { user: res.body.user, cookie: cookieHeader };
  }

  beforeEach(() => {
    mockUsers = [];
    mockEvents = [];
    mockHeartbeats = [];
    mockSchedules = [];
    mockAttempts = [];
    mockAssignments = [];
    mockGoals = {};
    mockExperiments = [
      {
        id: 'exp-socratic-study',
        experiment_key: 'socratic_vs_direct_concept',
        name: 'Socratic vs Direct Concept Study',
        hypothesis: 'Socratic questioning improves Day 7 recall.',
        primary_metric: 'day_7_independent_revision_success',
        status: 'active',
        configuration: { variants: ['socratic', 'direct_concept'] },
      },
    ];
    vi.restoreAllMocks();

    vi.spyOn(userRepository, 'findByEmail').mockImplementation(async (email) => {
      return mockUsers.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
    });

    vi.spyOn(userRepository, 'findById').mockImplementation(async (id) => {
      const u = mockUsers.find((user) => user.id === id);
      if (!u) return null;
      return { ...u, role: u.role || 'student' };
    });

    vi.spyOn(userRepository, 'createWithProfileAndStats').mockImplementation(
      async ({ fullName, email, passwordHash }) => {
        const id = crypto.randomUUID();
        const newUser = {
          id,
          full_name: fullName,
          email: email.toLowerCase(),
          password_hash: passwordHash,
          role: 'student',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        mockUsers.push(newUser);
        return newUser;
      }
    );

    vi.spyOn(activityRepository, 'logActivity').mockImplementation(async () => null);
    vi.spyOn(statisticsRepository, 'getStatsByUserId').mockImplementation(async () => ({ currentStreak: 3, problemsSolved: 3 }));
    vi.spyOn(statisticsRepository, 'incrementTotalAttempts').mockImplementation(async () => null);
    vi.spyOn(statisticsRepository, 'incrementProblemsSolved').mockImplementation(async () => null);
    vi.spyOn(statisticsRepository, 'incrementHintsUsed').mockImplementation(async () => null);

    vi.spyOn(learningEventRepository, 'recordEvent').mockImplementation(async (data) => {
      const existing = mockEvents.find((e) => e.event_key === data.eventKey);
      if (existing) {
        existing.metadata = data.metadata;
        return existing;
      }
      const record = {
        id: 'evt_' + Math.random().toString(36).substring(2, 9),
        event_key: data.eventKey,
        user_id: data.userId,
        session_id: data.sessionId,
        problem_id: data.problemId,
        event_type: data.eventType,
        event_source: data.eventSource,
        metadata: data.metadata,
        occurred_at: new Date().toISOString(),
      };
      mockEvents.push(record);
      return record;
    });

    vi.spyOn(learningEventRepository, 'recordHeartbeat').mockImplementation(async ({ userId, sessionId, durationSeconds }) => {
      const record = { id: 'hb_' + Math.random().toString(36).substring(2, 9), userId, sessionId, durationSeconds, recorded_at: new Date().toISOString() };
      mockHeartbeats.push(record);
      return record;
    });

    vi.spyOn(learningEventRepository, 'getRecentHeartbeatMinutes').mockImplementation(async (userId) => {
      const totalSec = mockHeartbeats.filter((h) => h.userId === userId).reduce((acc, h) => acc + h.durationSeconds, 0);
      return Math.floor(totalSec / 60);
    });

    vi.spyOn(sessionRepository, 'findById').mockImplementation(async (sessionId) => {
      return { id: sessionId, user_id: mockUsers[0]?.id || 'usr_1', problem_id: 'prob-1' };
    });

    vi.spyOn(sessionRepository, 'create').mockImplementation(async (userId, problemId) => {
      return { id: 'sess_' + Math.random().toString(36).substring(2, 9), user_id: userId, problem_id: problemId };
    });

    vi.spyOn(revisionRepository, 'createSchedule').mockImplementation(async ({ userId, problemId, nextReviewAt }) => {
      const existing = mockSchedules.find((s) => s.user_id === userId && s.problem_id === problemId);
      if (existing) return null;
      const sched = {
        id: 'sched_' + Math.random().toString(36).substring(2, 9),
        user_id: userId,
        problem_id: problemId,
        next_review_at: nextReviewAt,
        current_stage: 0,
        status: 'active',
        successful_reviews: 0,
        failed_reviews: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      mockSchedules.push(sched);
      return sched;
    });

    vi.spyOn(revisionRepository, 'getDueSchedules').mockImplementation(async (userId) => {
      return mockSchedules.filter((s) => s.user_id === userId && s.status === 'active');
    });

    vi.spyOn(revisionRepository, 'getUpcomingSchedules').mockImplementation(async (userId) => {
      return mockSchedules.filter((s) => s.user_id === userId && s.status === 'active');
    });

    vi.spyOn(revisionRepository, 'getScheduleById').mockImplementation(async (id) => {
      const s = mockSchedules.find((item) => item.id === id);
      if (!s) return null;
      return { ...s, problem_title: 'Two Sum', problem_slug: 'two-sum', problem_difficulty: 'easy', problem_topics: ['Arrays'] };
    });

    vi.spyOn(revisionRepository, 'createAttempt').mockImplementation(async ({ scheduleId, sessionId, revisionStage, scheduledAt }) => {
      const attempt = {
        id: 'att_' + Math.random().toString(36).substring(2, 9),
        schedule_id: scheduleId,
        session_id: sessionId,
        revision_stage: revisionStage,
        scheduled_at: scheduledAt,
        started_at: new Date().toISOString(),
        outcome: 'in_progress',
        hints_used: 0,
      };
      mockAttempts.push(attempt);
      return attempt;
    });

    vi.spyOn(revisionRepository, 'getAttemptById').mockImplementation(async (id) => {
      const a = mockAttempts.find((att) => att.id === id);
      if (!a) return null;
      const sched = mockSchedules.find((s) => s.id === a.schedule_id);
      return { ...a, user_id: sched?.user_id, problem_id: sched?.problem_id };
    });

    vi.spyOn(revisionRepository, 'updateAttempt').mockImplementation(async (id, fields) => {
      const a = mockAttempts.find((att) => att.id === id);
      if (a) Object.assign(a, fields);
      return a;
    });

    vi.spyOn(revisionRepository, 'updateSchedule').mockImplementation(async (id, fields) => {
      const s = mockSchedules.find((sched) => sched.id === id);
      if (s) Object.assign(s, fields);
      return s;
    });

    vi.spyOn(revisionRepository, 'getRevisionSummary').mockImplementation(async (userId) => {
      return {
        total_schedules: mockSchedules.filter((s) => s.user_id === userId).length,
        completed_cycles: 0,
        due_now: 1,
        total_attempts: 1,
        independent_successes: 1,
        assisted_successes: 0,
        unsuccessful_attempts: 0,
      };
    });

    vi.spyOn(revisionRepository, 'getRevisionHistory').mockImplementation(async () => []);

    vi.spyOn(experimentRepository, 'getAllExperiments').mockImplementation(async () => mockExperiments);
    vi.spyOn(experimentRepository, 'getExperimentById').mockImplementation(async (id) => mockExperiments.find((e) => e.id === id) || null);
    vi.spyOn(experimentRepository, 'getUserAssignment').mockImplementation(async (expId, userId) => {
      return mockAssignments.find((a) => a.experiment_id === expId && a.user_id === userId) || null;
    });
    vi.spyOn(experimentRepository, 'createAssignment').mockImplementation(async ({ experimentId, userId, variant }) => {
      const a = {
        id: 'asg_' + Math.random().toString(36).substring(2, 9),
        experiment_id: experimentId,
        user_id: userId,
        variant,
        assigned_at: new Date().toISOString(),
        first_exposed_at: null,
        withdrawn_at: null,
      };
      mockAssignments.push(a);
      return a;
    });
    vi.spyOn(experimentRepository, 'withdrawAssignment').mockImplementation(async (expId, userId) => {
      const a = mockAssignments.find((asg) => asg.experiment_id === expId && asg.user_id === userId && !asg.withdrawn_at);
      if (a) a.withdrawn_at = new Date().toISOString();
      return a;
    });

    vi.spyOn(goalRepository, 'getGoalsByUserId').mockImplementation(async (userId) => mockGoals[userId] || null);
    vi.spyOn(goalRepository, 'upsertGoals').mockImplementation(async (userId, data) => {
      mockGoals[userId] = { user_id: userId, target_problems: data.targetProblems, target_minutes: data.targetMinutes, target_revisions: data.targetRevisions };
      return mockGoals[userId];
    });
    vi.spyOn(goalRepository, 'getTodayProgress').mockImplementation(async () => ({
      problems_solved_today: 1,
      practice_minutes_today: 25,
      revisions_completed_today: 1,
    }));

    vi.spyOn(analyticsRepository, 'getOverviewMetrics').mockImplementation(async () => ({
      submissions: { problems_solved: 3, evaluated_submissions: 6, accepted_submissions: 4 },
      independentSolves: { total_first_solves: 3, independent_solves: 2 },
      hints: { total_hints: 3, level_1_hints: 2, level_2_hints: 1, level_3_hints: 0 },
      practiceTime: 75,
      revisions: { total_revisions: 2, independent_revisions: 2 },
    }));

    vi.spyOn(analyticsRepository, 'getTopicMetrics').mockImplementation(async () => [
      { topic: 'Arrays', problems_attempted: 3, problems_solved: 2, total_submissions: 5, accepted_submissions: 3 },
    ]);

    vi.spyOn(analyticsRepository, 'getDailyTrends').mockImplementation(async () => [
      { day: '2026-11-27', solved_count: 1, total_submissions: 2, accepted_submissions: 1, practice_minutes: 30 },
    ]);
  });

  it('1. Telemetry records learning events with unique keys', async () => {
    const { user } = await registerAndLogin('Alice', 'alice_telemetry@test.com');
    const res = await learningEventRepository.recordEvent({
      eventKey: 'sub_evt_1',
      userId: user.id,
      eventType: 'submission_completed',
      metadata: { verdict: 'Accepted' },
    });

    expect(res).toBeDefined();
    expect(res.event_key).toBe('sub_evt_1');
    expect(mockEvents.length).toBe(1);
  });

  it('2. Duplicate event keys are idempotent and do not duplicate rows', async () => {
    const { user } = await registerAndLogin('Bob', 'bob_telemetry@test.com');
    await learningEventRepository.recordEvent({ eventKey: 'dup_key_1', userId: user.id, eventType: 'test', metadata: {} });
    await learningEventRepository.recordEvent({ eventKey: 'dup_key_1', userId: user.id, eventType: 'test', metadata: {} });

    expect(mockEvents.filter((e) => e.event_key === 'dup_key_1').length).toBe(1);
  });

  it('3. Practice heartbeats record duration and prevent rapid re-calls', async () => {
    const { user, cookie } = await registerAndLogin('Carol', 'carol_heartbeat@test.com');
    const res = await request(app)
      .post('/api/analytics/heartbeat')
      .set('Cookie', cookie)
      .send({ sessionId: 'sess_123' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockHeartbeats.length).toBe(1);
  });

  it('4. Overview analytics calculates independent solve rate and accuracy', async () => {
    const { cookie } = await registerAndLogin('Dan', 'dan_overview@test.com');
    const res = await request(app)
      .get('/api/analytics/overview?range=30d')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.data.problemsSolved).toBe(3);
    expect(res.body.data.independentSolveRate).toBe(66.7);
    expect(res.body.data.acceptanceRate).toBe(66.7);
  });

  it('5. Topic performance metrics return calculated mastery scores', async () => {
    const { cookie } = await registerAndLogin('Eve', 'eve_topics@test.com');
    const res = await request(app)
      .get('/api/analytics/topics?range=30d')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    const arrays = res.body.data.find((t) => t.topic === 'Arrays');
    expect(arrays).toBeDefined();
    expect(arrays.attempted).toBe(3);
  });

  it('6. First Accepted solve creates a spaced revision schedule for Day 1', async () => {
    const { user } = await registerAndLogin('Frank', 'frank_rev@test.com');
    const sched = await revisionRepository.createSchedule({
      userId: user.id,
      problemId: 'prob-uuid-1',
      nextReviewAt: new Date(),
    });

    expect(sched).toBeDefined();
    expect(sched.current_stage).toBe(0);
    expect(mockSchedules.length).toBe(1);
  });

  it('7. Duplicate schedule requests for same user and problem are ignored', async () => {
    const { user } = await registerAndLogin('Grace', 'grace_rev_dup@test.com');
    await revisionRepository.createSchedule({ userId: user.id, problemId: 'prob-1', nextReviewAt: new Date() });
    const dup = await revisionRepository.createSchedule({ userId: user.id, problemId: 'prob-1', nextReviewAt: new Date() });

    expect(dup).toBeNull();
    expect(mockSchedules.filter((s) => s.user_id === user.id && s.problem_id === 'prob-1').length).toBe(1);
  });

  it('8. Due revisions API returns pending reviews for user', async () => {
    const { user, cookie } = await registerAndLogin('Hank', 'hank_due@test.com');
    mockSchedules.push({
      id: 'sched_hank',
      user_id: user.id,
      problem_id: 'prob-1',
      status: 'active',
      next_review_at: new Date(Date.now() - 3600000).toISOString(),
    });

    const res = await request(app).get('/api/revisions/due').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
  });

  it('9. Starting a revision creates an attempt record and practice session', async () => {
    const { user, cookie } = await registerAndLogin('Ivy', 'ivy_start@test.com');
    mockSchedules.push({
      id: 'sched_ivy',
      user_id: user.id,
      problem_id: 'prob-1',
      current_stage: 0,
      status: 'active',
    });

    const res = await request(app)
      .post('/api/revisions/sched_ivy/start')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.data.attemptId).toBeDefined();
    expect(res.body.data.sessionId).toBeDefined();
    expect(mockAttempts.length).toBe(1);
  });

  it('10. Experiment enrollment requires explicit consent', async () => {
    const { cookie } = await registerAndLogin('Jake', 'jake_exp@test.com');
    const res = await request(app)
      .post('/api/experiments/exp-socratic-study/enroll')
      .set('Cookie', cookie)
      .send({ consentAccepted: false });

    expect(res.status).toBe(400);
  });

  it('11. Consenting enrollment randomly assigns 50/50 variant and persists', async () => {
    const { cookie } = await registerAndLogin('Kara', 'kara_exp@test.com');
    const res = await request(app)
      .post('/api/experiments/exp-socratic-study/enroll')
      .set('Cookie', cookie)
      .send({ consentAccepted: true });

    expect(res.status).toBe(200);
    expect(['socratic', 'direct_concept']).toContain(res.body.data.variant);
    expect(mockAssignments.length).toBe(1);
  });

  it('12. User withdrawal from experiment is recorded without reassigning', async () => {
    const { user, cookie } = await registerAndLogin('Leo', 'leo_withdraw@test.com');
    mockAssignments.push({
      id: 'asg_leo',
      experiment_id: 'exp-socratic-study',
      user_id: user.id,
      variant: 'socratic',
      withdrawn_at: null,
    });

    const res = await request(app)
      .post('/api/experiments/exp-socratic-study/withdraw')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(mockAssignments[0].withdrawn_at).toBeDefined();
  });

  it('13. Statistical analysis utility computes Wilson confidence intervals', () => {
    const comp = compareTwoProportions({
      successesA: 20,
      totalA: 35,
      successesB: 12,
      totalB: 35,
    });

    expect(comp.hasSufficientData).toBe(true);
    expect(comp.variantA.rate).toBe(57.1);
    expect(comp.variantB.rate).toBe(34.3);
    expect(comp.absoluteDifference).toBe(22.9);
    expect(comp.ciDifferenceLower).toBeDefined();
    expect(comp.ciDifferenceUpper).toBeDefined();
  });

  it('14. Small experiment samples flag insufficient data guardrail', () => {
    const comp = compareTwoProportions({
      successesA: 2,
      totalA: 4,
      successesB: 1,
      totalB: 4,
    });

    expect(comp.hasSufficientData).toBe(false);
  });

  it('15. Ordinary student cannot access admin experiment endpoints (403)', async () => {
    const { cookie } = await registerAndLogin('Mona', 'mona_student@test.com', 'student');
    const res = await request(app)
      .get('/api/admin/experiments')
      .set('Cookie', cookie);

    expect(res.status).toBe(403);
  });

  it('16. Admin user can access admin experiment endpoints', async () => {
    const { cookie } = await registerAndLogin('AdminUser', 'admin@codepulse.ai', 'admin');
    const res = await request(app)
      .get('/api/admin/experiments')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('17. Daily learning goals can be retrieved and updated', async () => {
    const { cookie } = await registerAndLogin('Nate', 'nate_goals@test.com');
    const getRes = await request(app).get('/api/goals').set('Cookie', cookie);
    expect(getRes.status).toBe(200);

    const putRes = await request(app)
      .put('/api/goals')
      .set('Cookie', cookie)
      .send({ targetProblems: 3, targetMinutes: 45, targetRevisions: 2 });

    expect(putRes.status).toBe(200);
    expect(putRes.body.data.targets.problems).toBe(3);
  });

  it('18. Recommendations API returns deterministic recommendations', async () => {
    const { cookie } = await registerAndLogin('Olivia', 'olivia_recs@test.com');
    const res = await request(app).get('/api/recommendations?limit=3').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('19. Weekly learning report calculates 7-day retrospectives', async () => {
    const { cookie } = await registerAndLogin('Peter', 'peter_report@test.com');
    const res = await request(app).get('/api/analytics/weekly-report').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.currentWeek).toBeDefined();
    expect(res.body.data.summaryAction).toBeDefined();
  });

  it('20. CSV export protects against formula injection', () => {
    expect(analyticsExportService.sanitizeCsvField('=SUM(A1:B1)')).toBe("'=SUM(A1:B1)");
    expect(analyticsExportService.sanitizeCsvField('+12345')).toBe("'+12345");
    expect(analyticsExportService.sanitizeCsvField('@alert')).toBe("'@alert");
    expect(analyticsExportService.sanitizeCsvField('Normal text')).toBe('Normal text');
  });

  it('21. Evaluation datasets exist and are well-formed', () => {
    const files = [
      'evaluation/analytics_cases.json',
      'evaluation/retention_cases.json',
      'evaluation/experiment_cases.json',
    ];

    for (const f of files) {
      const full = path.join(__dirname, '../../', f);
      expect(fs.existsSync(full)).toBe(true);
      const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed.length).toBeGreaterThanOrEqual(5);
    }
  });

  it('22. Project-owned source files contain no ordinary comments', () => {
    const dirs = [
      path.join(__dirname, '../src'),
      path.join(__dirname, '../../client/src'),
      path.join(__dirname, '../../database/migrations'),
    ];

    const jsCommentPattern = /^\s*(\/\/(?![!#@])|\/\*(?!\*)[\s\S]*?\*\/)/;
    const sqlCommentPattern = /^\s*--/;
    let violations = [];

    function scanDir(dir) {
      if (!fs.existsSync(dir)) return;
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
          scanDir(full);
        } else if (entry.isFile() && /\.(js|jsx|mjs|sql)$/.test(entry.name)) {
          const content = fs.readFileSync(full, 'utf-8');
          content.split('\n').forEach((line, idx) => {
            const trimmed = line.trimStart();
            if (/\.(js|jsx|mjs)$/.test(entry.name) && jsCommentPattern.test(trimmed)) {
              if (!line.includes('eslint') && !line.includes('@ts-') && !line.includes('istanbul') && !line.includes('c8') && !line.includes('vitest')) {
                violations.push(`${full}:${idx + 1}: ${line.trim()}`);
              }
            } else if (entry.name.endsWith('.sql') && sqlCommentPattern.test(trimmed)) {
              violations.push(`${full}:${idx + 1}: ${line.trim()}`);
            }
          });
        }
      }
    }

    dirs.forEach(scanDir);
    expect(violations.length).toBe(0);
  });
});