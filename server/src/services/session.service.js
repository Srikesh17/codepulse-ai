import { sessionRepository } from '../repositories/session.repository.js';
import { problemRepository } from '../repositories/problem.repository.js';
import { activityRepository } from '../repositories/activity.repository.js';
import { statisticsRepository } from '../repositories/statistics.repository.js';

export class SessionService {
  async startOrResumeSession(userId, problemId) {
    let problem = null;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(problemId);
    if (isUuid) {
      problem = await problemRepository.findById(problemId);
    }
    if (!problem) {
      problem = await problemRepository.findBySlug(problemId);
    }
    if (!problem) {
      problem = await problemRepository.findById(problemId);
    }
    if (!problem) {
      const err = new Error('Problem not found.');
      err.status = 404;
      err.isPublic = true;
      throw err;
    }

    const existing = await sessionRepository.findActiveSession(userId, problem.id);

    if (existing) {
      await sessionRepository.updateLastActive(existing.id);
      await activityRepository.logActivity(userId, 'practice_session_resumed', {
        slug: problem.slug,
        sessionId: existing.id,
      });

      return {
        session: existing,
        problem,
        draft: {
          code: existing.code ?? problem.starter_code,
          version: existing.version ?? 0,
          language: existing.language ?? 'python',
        },
        isNew: false,
      };
    }

    const session = await sessionRepository.create(userId, problem.id);

    const { draft } = await sessionRepository.upsertDraft(
      session.id,
      problem.starter_code,
      0,
      'python'
    );

    await activityRepository.logActivity(userId, 'practice_session_started', {
      slug: problem.slug,
      sessionId: session.id,
    });

    return {
      session,
      problem,
      draft: {
        code: problem.starter_code,
        version: 1,
        language: 'python',
      },
      isNew: true,
    };
  }

  async saveDraft(userId, sessionId, code, version, language = 'python') {
    await this._assertSessionOwner(userId, sessionId);

    const result = await sessionRepository.upsertDraft(sessionId, code, version, language);

    if (result.conflict) {
      const err = new Error(
        `Draft version conflict. Your version ${version} is behind stored version ${result.storedVersion}. Please reload.`
      );
      err.status = 409;
      err.isPublic = true;
      err.storedVersion = result.storedVersion;
      throw err;
    }

    await sessionRepository.updateLastActive(sessionId);
    return result.draft;
  }

  async createAttempt(userId, sessionId, code, attemptType, language = 'python') {
    const session = await this._assertSessionOwner(userId, sessionId);

    const attempt = await sessionRepository.createAttempt(
      sessionId,
      code,
      language,
      attemptType
    );

    if (attemptType === 'manual_snapshot') {
      await statisticsRepository.incrementTotalAttempts(userId);
    }

    await activityRepository.logActivity(userId, 'code_snapshot_saved', {
      sessionId,
      attemptId: attempt.id,
    });

    return attempt;
  }

  async getSession(userId, sessionId) {
    return this._assertSessionOwner(userId, sessionId);
  }

  async getUserSessions(userId) {
    return sessionRepository.findByUserId(userId);
  }

  async getAttempts(userId, sessionId) {
    await this._assertSessionOwner(userId, sessionId);
    return sessionRepository.getAttempts(sessionId);
  }

  async _assertSessionOwner(userId, sessionId) {
    const session = await sessionRepository.findById(sessionId);
    if (!session) {
      const err = new Error('Practice session not found.');
      err.status = 404;
      err.isPublic = true;
      throw err;
    }
    if (session.user_id !== userId) {
      const err = new Error('Access denied. This session belongs to a different user.');
      err.status = 403;
      err.isPublic = true;
      throw err;
    }
    return session;
  }
}

export const sessionService = new SessionService();
