import { learningEventRepository } from '../repositories/learningEvent.repository.js';
import { sessionRepository } from '../repositories/session.repository.js';

export class LearningEventService {
  constructor(repo = learningEventRepository, sessRepo = sessionRepository) {
    this.repo = repo;
    this.sessionRepository = sessRepo;
    this.recentHeartbeats = new Map();
  }

  async logEvent({ eventKey, userId, sessionId = null, problemId = null, eventType, eventSource = 'server', metadata = {} }) {
    if (!eventKey || !userId || !eventType) return null;
    return this.repo.recordEvent({
      eventKey,
      userId,
      sessionId,
      problemId,
      eventType,
      eventSource,
      metadata,
    });
  }

  async recordHeartbeat({ userId, sessionId }) {
    const session = await this.sessionRepository.findById(sessionId);
    if (!session || session.user_id !== userId) {
      const err = new Error('Session not found or access denied.');
      err.status = 403;
      throw err;
    }

    const now = Date.now();
    const lastKey = `${userId}:${sessionId}`;
    const lastTime = this.recentHeartbeats.get(lastKey) || 0;

    if (now - lastTime < 15000) {
      return { recorded: false, reason: 'rate_limited', minutes: await this.repo.getRecentHeartbeatMinutes(userId) };
    }

    this.recentHeartbeats.set(lastKey, now);
    await this.repo.recordHeartbeat({ userId, sessionId, durationSeconds: 30 });
    const totalMinutes = await this.repo.getRecentHeartbeatMinutes(userId);

    return { recorded: true, totalMinutes };
  }
}

export const learningEventService = new LearningEventService();