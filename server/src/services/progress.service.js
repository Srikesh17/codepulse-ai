import { progressRepository } from '../repositories/progress.repository.js';
import { statisticsRepository } from '../repositories/statistics.repository.js';
import { activityRepository } from '../repositories/activity.repository.js';
import { sessionRepository } from '../repositories/session.repository.js';
import { revisionService } from './revision.service.js';
import { learningEventService } from './learningEvent.service.js';

export class ProgressService {
  constructor(
    progRepo = progressRepository,
    statsRepo = statisticsRepository,
    actRepo = activityRepository,
    sessRepo = sessionRepository,
    revService = revisionService,
    eventService = learningEventService
  ) {
    this.progressRepository = progRepo;
    this.statisticsRepository = statsRepo;
    this.activityRepository = actRepo;
    this.sessionRepository = sessRepo;
    this.revisionService = revService;
    this.eventService = eventService;
  }

  async recordAccepted({ userId, problemId, sessionId }) {
    const { progress, isFirstSolve } = await this.progressRepository.recordAccepted(userId, problemId);

    if (isFirstSolve) {
      await this.statisticsRepository.incrementProblemsSolved(userId);
      await this.activityRepository.logActivity(userId, 'problem_solved', { problemId });
      if (sessionId) {
        await this.sessionRepository.updateStatus(sessionId, 'completed');
      }
      try {
        await this.revisionService.onProblemFirstSolved({ userId, problemId });
      } catch {}
      try {
        await this.eventService.logEvent({
          eventKey: `psolve_${userId}_${problemId}`,
          userId,
          sessionId,
          problemId,
          eventType: 'problem_solved',
          metadata: { isFirstSolve: true },
        });
      } catch {}
    }

    await this.statisticsRepository.incrementTotalAttempts(userId);

    return { progress, isFirstSolve };
  }

  async recordAttempt({ userId, problemId }) {
    const progress = await this.progressRepository.recordAttempt(userId, problemId);
    await this.statisticsRepository.incrementTotalAttempts(userId);
    return progress;
  }

  async getProgress(userId, problemId) {
    return this.progressRepository.getUserProblemProgress(userId, problemId);
  }

  async getAllProgress(userId) {
    return this.progressRepository.getUserAllProgress(userId);
  }
}

export const progressService = new ProgressService();
