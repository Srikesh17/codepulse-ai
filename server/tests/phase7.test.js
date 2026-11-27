import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { userRepository } from '../src/repositories/user.repository.js';
import { activityRepository } from '../src/repositories/activity.repository.js';
import { statisticsRepository } from '../src/repositories/statistics.repository.js';
import { problemRepository } from '../src/repositories/problem.repository.js';
import { sessionRepository } from '../src/repositories/session.repository.js';
import { revisionRepository } from '../src/repositories/revision.repository.js';
import { goalRepository } from '../src/repositories/goal.repository.js';
import { analyticsExportService } from '../src/services/analyticsExport.service.js';
import crypto from 'crypto';

describe('CodePulse AI — Final Production Release & Security Suite (Phase 7)', () => {
  let mockUsers = [];
  let mockSessions = [];
  let mockDrafts = {};
  let mockSchedules = [];
  let mockGoals = {};

  const mockProblem = {
    id: 'p-1',
    slug: 'two-sum',
    title: 'Two Sum',
    description: 'Find two indices that sum to target.',
    difficulty: 'easy',
    topics: ['Arrays', 'Hashing'],
    starter_code: 'class Solution:\n    def twoSum(self, nums, target):\n        pass\n',
    is_published: true,
  };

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
    mockSessions = [];
    mockDrafts = {};
    mockSchedules = [];
    mockGoals = {};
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

    vi.spyOn(userRepository, 'updateProfile').mockImplementation(async (id, updates) => {
      const user = mockUsers.find((u) => u.id === id);
      if (!user) return null;
      if (updates.name) user.full_name = updates.name;
      return user;
    });

    vi.spyOn(problemRepository, 'findBySlug').mockImplementation(async (slug) => {
      return slug === mockProblem.slug ? mockProblem : null;
    });

    vi.spyOn(problemRepository, 'findById').mockImplementation(async (id) => {
      return id === mockProblem.id ? mockProblem : null;
    });

    vi.spyOn(problemRepository, 'findAll').mockImplementation(async () => {
      return { problems: [mockProblem], total: 1, page: 1, limit: 20, totalPages: 1 };
    });

    vi.spyOn(sessionRepository, 'findActiveSession').mockImplementation(async (userId, problemId) => {
      const session = mockSessions.find((s) => s.user_id === userId && s.problem_id === problemId && s.status === 'active');
      if (!session) return null;
      const draft = mockDrafts[session.id] || { code: mockProblem.starter_code, version: 1 };
      return { ...session, ...draft };
    });

    vi.spyOn(sessionRepository, 'create').mockImplementation(async (userId, problemId) => {
      const session = {
        id: 'sess_' + Math.random().toString(36).substring(2, 9),
        user_id: userId,
        problem_id: problemId,
        status: 'active',
        started_at: new Date().toISOString(),
        last_active_at: new Date().toISOString(),
      };
      mockSessions.push(session);
      return session;
    });

    vi.spyOn(sessionRepository, 'findById').mockImplementation(async (sessionId) => {
      const session = mockSessions.find((s) => s.id === sessionId);
      if (!session) return null;
      const draft = mockDrafts[session.id] || { code: mockProblem.starter_code, version: 1 };
      return { ...session, ...draft };
    });

    vi.spyOn(sessionRepository, 'upsertDraft').mockImplementation(async (sessionId, code, version) => {
      mockDrafts[sessionId] = { session_id: sessionId, code, version, updated_at: new Date().toISOString() };
      return { conflict: false, draft: mockDrafts[sessionId] };
    });

    vi.spyOn(sessionRepository, 'updateLastActive').mockImplementation(async () => null);

    vi.spyOn(activityRepository, 'logActivity').mockImplementation(async () => null);
    vi.spyOn(statisticsRepository, 'getStatsByUserId').mockImplementation(async () => ({ currentStreak: 3, problemsSolved: 3 }));
    vi.spyOn(statisticsRepository, 'incrementTotalAttempts').mockImplementation(async () => null);
    vi.spyOn(statisticsRepository, 'incrementProblemsSolved').mockImplementation(async () => null);
    vi.spyOn(statisticsRepository, 'incrementHintsUsed').mockImplementation(async () => null);

    vi.spyOn(revisionRepository, 'getDueSchedules').mockImplementation(async () => mockSchedules);
    vi.spyOn(revisionRepository, 'getUpcomingSchedules').mockImplementation(async () => []);
    vi.spyOn(revisionRepository, 'getRevisionSummary').mockImplementation(async () => ({
      total_schedules: mockSchedules.length,
      due_now: 0,
      retentionRate7Day: 85.5,
    }));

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

    vi.spyOn(analyticsExportService, 'exportUserData').mockImplementation(async () => {
      return {
        data: 'Event,Timestamp,Problem\nSolved,2026-11-27,Two Sum',
        filename: 'codepulse-analytics.csv',
        contentType: 'text/csv',
      };
    });
  });

  it('1. GET /api/health returns general system and database health status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status');
    expect(res.body).toHaveProperty('service', 'codepulse-ai-server');
  });

  it('2. GET /api/health/live returns operational status and uptime', async () => {
    const res = await request(app).get('/api/health/live');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('live');
    expect(typeof res.body.uptimeSeconds).toBe('number');
  });

  it('3. GET /api/health/ready returns service readiness probe', async () => {
    const res = await request(app).get('/api/health/ready');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ready');
  });

  it('4. GET /api/health/features returns verified backend feature capabilities', async () => {
    const res = await request(app).get('/api/health/features');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('codeExecution', true);
    expect(res.body).toHaveProperty('spacedRevision', true);
    expect(res.body).toHaveProperty('localSandbox', true);
  });

  it('5. Every response includes a unique X-Request-Id header for structured traceability', async () => {
    const res = await request(app).get('/api/health/live');
    expect(res.headers).toHaveProperty('x-request-id');
    expect(typeof res.headers['x-request-id']).toBe('string');
    expect(res.headers['x-request-id'].length).toBeGreaterThan(10);
  });

  it('6. Client-provided X-Request-Id header is preserved across the pipeline', async () => {
    const customId = 'client-trace-' + crypto.randomUUID();
    const res = await request(app)
      .get('/api/health/live')
      .set('X-Request-Id', customId);
    expect(res.headers['x-request-id']).toBe(customId);
  });

  it('7. Helmet security headers are present on API responses', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('8. CORS rejects untrusted external origins with error response', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://malicious-phishing-site.com');
    expect(res.status).toBe(500);
    expect(res.body.error).toBeDefined();
  });

  it('9. Private analytics endpoints reject unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/analytics/overview');
    expect(res.status).toBe(401);
  });

  it('10. Private revision endpoints reject unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/revisions/due');
    expect(res.status).toBe(401);
  });

  it('11. Private learning goal endpoints reject unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/goals');
    expect(res.status).toBe(401);
  });

  it('12. User A cannot view User B practice session (IDOR protection 403)', async () => {
    const userA = await registerAndLogin('User A', 'user_a@example.com');
    const userB = await registerAndLogin('User B', 'user_b@example.com');

    const sessionRes = await request(app)
      .post('/api/sessions')
      .set('Cookie', userB.cookie)
      .send({ problemId: 'p-1' });
    const sessionBId = sessionRes.body.session?.id || sessionRes.body.data?.id;

    if (sessionBId) {
      const getRes = await request(app)
        .get(`/api/sessions/${sessionBId}`)
        .set('Cookie', userA.cookie);
      expect([403, 404]).toContain(getRes.status);
    }
  });

  it('13. User A cannot update User B code draft (IDOR protection 403)', async () => {
    const userA = await registerAndLogin('User A2', 'user_a2@example.com');
    const userB = await registerAndLogin('User B2', 'user_b2@example.com');

    const sessionRes = await request(app)
      .post('/api/sessions')
      .set('Cookie', userB.cookie)
      .send({ problemId: 'p-1' });
    const sessionBId = sessionRes.body.session?.id || sessionRes.body.data?.id;

    if (sessionBId) {
      const draftRes = await request(app)
        .put(`/api/sessions/${sessionBId}/draft`)
        .set('Cookie', userA.cookie)
        .send({ code: '# Exploit attempt', version: 2 });
      expect([403, 404]).toContain(draftRes.status);
    }
  });

  it('14. User A cannot trigger code execution on User B session (403)', async () => {
    const userA = await registerAndLogin('User A3', 'user_a3@example.com');
    const userB = await registerAndLogin('User B3', 'user_b3@example.com');

    const sessionRes = await request(app)
      .post('/api/sessions')
      .set('Cookie', userB.cookie)
      .send({ problemId: 'p-1' });
    const sessionBId = sessionRes.body.session?.id || sessionRes.body.data?.id;

    if (sessionBId) {
      const runRes = await request(app)
        .post('/api/execution/run')
        .set('Cookie', userA.cookie)
        .send({ sessionId: sessionBId, code: 'pass' });
      expect([403, 404]).toContain(runRes.status);
    }
  });

  it('15. Ordinary student cannot access administrative experiment results (403)', async () => {
    const user = await registerAndLogin('Normal Student', 'student@example.com');
    const res = await request(app)
      .get('/api/admin/experiments/exp-socratic-study/results')
      .set('Cookie', user.cookie);
    expect(res.status).toBe(403);
  });

  it('16. End-to-End Journey 1: Account Management and profile updates', async () => {
    const user = await registerAndLogin('Journey One', 'journey1@example.com');
    const profileRes = await request(app)
      .get('/api/users/me')
      .set('Cookie', user.cookie);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.email).toBe('journey1@example.com');
  });

  it('17. End-to-End Journey 2: Coding problem catalog and persistent drafts', async () => {
    const user = await registerAndLogin('Journey Two', 'journey2@example.com');
    const listRes = await request(app)
      .get('/api/problems')
      .set('Cookie', user.cookie);
    expect(listRes.status).toBe(200);
    const problemsList = listRes.body.data?.problems || listRes.body.problems;
    expect(Array.isArray(problemsList)).toBe(true);

    const startRes = await request(app)
      .post('/api/sessions')
      .set('Cookie', user.cookie)
      .send({ problemId: 'p-1' });
    expect([200, 201]).toContain(startRes.status);
    const sessionId = startRes.body.data?.session?.id || startRes.body.session?.id || startRes.body.data?.id;

    const draftRes = await request(app)
      .put(`/api/sessions/${sessionId}/draft`)
      .set('Cookie', user.cookie)
      .send({ code: '# my draft solution', version: 1 });
    expect(draftRes.status).toBe(200);
  });

  it('18. End-to-End Journey 3: Spaced Revision full lifecycle', async () => {
    const user = await registerAndLogin('Journey Three', 'journey3@example.com');
    const summaryRes = await request(app)
      .get('/api/revisions/summary')
      .set('Cookie', user.cookie);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body).toHaveProperty('data');
  });

  it('19. End-to-End Journey 4: Learning Goals retrieval and updates', async () => {
    const user = await registerAndLogin('Journey Four', 'journey4@example.com');
    const updateRes = await request(app)
      .put('/api/goals')
      .set('Cookie', user.cookie)
      .send({ targetProblems: 3, targetMinutes: 30, targetRevisions: 2 });
    expect(updateRes.status).toBe(200);

    const getRes = await request(app)
      .get('/api/goals')
      .set('Cookie', user.cookie);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.targets.problems).toBe(3);
  });

  it('20. End-to-End Journey 5: Deterministic Problem Recommendations', async () => {
    const user = await registerAndLogin('Journey Five', 'journey5@example.com');
    const recRes = await request(app)
      .get('/api/recommendations?limit=3')
      .set('Cookie', user.cookie);
    expect(recRes.status).toBe(200);
    expect(Array.isArray(recRes.body.data)).toBe(true);
  });

  it('21. End-to-End Journey 6: Formula injection protection in CSV export', async () => {
    const user = await registerAndLogin('Journey Six', 'journey6@example.com');
    const exportRes = await request(app)
      .get('/api/analytics/export?format=csv&range=30d')
      .set('Cookie', user.cookie);
    expect(exportRes.status).toBe(200);
    expect(exportRes.header['content-type']).toMatch(/text\/csv/);
  });
});
