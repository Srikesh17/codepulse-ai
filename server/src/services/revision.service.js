import { revisionRepository } from '../repositories/revision.repository.js';
import { sessionRepository } from '../repositories/session.repository.js';
import { problemRepository } from '../repositories/problem.repository.js';
import { submissionRepository } from '../repositories/submission.repository.js';
import { tutorRepository } from '../repositories/tutor.repository.js';
import { learningEventService } from './learningEvent.service.js';
import { calculateNextReviewDate, calculateRescheduleDate, REVISION_INTERVAL_DAYS } from '../utils/revisionScheduler.js';

export class RevisionService {
  constructor(
    revRepo = revisionRepository,
    sessRepo = sessionRepository,
    probRepo = problemRepository,
    subRepo = submissionRepository,
    tutRepo = tutorRepository,
    eventService = learningEventService
  ) {
    this.revisionRepository = revRepo;
    this.sessionRepository = sessRepo;
    this.problemRepository = probRepo;
    this.submissionRepository = subRepo;
    this.tutorRepository = tutRepo;
    this.eventService = eventService;
  }

  async onProblemFirstSolved({ userId, problemId }) {
    const existing = await this.revisionRepository.getScheduleByProblem(userId, problemId);
    if (existing) return existing;

    const nextReviewAt = calculateNextReviewDate(0);
    const schedule = await this.revisionRepository.createSchedule({
      userId,
      problemId,
      nextReviewAt,
    });

    if (schedule) {
      await this.eventService.logEvent({
        eventKey: `rev_sched_${schedule.id}`,
        userId,
        problemId,
        eventType: 'revision_scheduled',
        metadata: { stage: 0, nextReviewAt },
      });
    }

    return schedule;
  }

  async getDueRevisions(userId) {
    return this.revisionRepository.getDueSchedules(userId);
  }

  async getUpcomingRevisions(userId) {
    return this.revisionRepository.getUpcomingSchedules(userId);
  }

  async startRevision({ userId, scheduleId }) {
    const schedule = await this.revisionRepository.getScheduleById(scheduleId);
    if (!schedule) {
      const err = new Error('Revision schedule not found.');
      err.status = 404;
      throw err;
    }

    if (schedule.user_id !== userId) {
      const err = new Error('Access denied. This schedule belongs to another student.');
      err.status = 403;
      throw err;
    }

    const session = await this.sessionRepository.create(userId, schedule.problem_id);
    const attempt = await this.revisionRepository.createAttempt({
      scheduleId,
      sessionId: session.id,
      revisionStage: schedule.current_stage,
      scheduledAt: schedule.next_review_at || new Date(),
    });

    await this.eventService.logEvent({
      eventKey: `rev_start_${attempt.id}`,
      userId,
      sessionId: session.id,
      problemId: schedule.problem_id,
      eventType: 'revision_started',
      metadata: { attemptId: attempt.id, stage: schedule.current_stage },
    });

    return {
      attemptId: attempt.id,
      sessionId: session.id,
      problemId: schedule.problem_id,
      problemTitle: schedule.problem_title,
      stage: schedule.current_stage,
      dayOffset: REVISION_INTERVAL_DAYS[schedule.current_stage] || 1,
    };
  }

  async finishRevision({ userId, attemptId, manualOutcome = null }) {
    const attempt = await this.revisionRepository.getAttemptById(attemptId);
    if (!attempt) {
      const err = new Error('Revision attempt not found.');
      err.status = 404;
      throw err;
    }

    if (attempt.user_id !== userId) {
      const err = new Error('Access denied.');
      err.status = 403;
      throw err;
    }

    if (attempt.outcome !== 'in_progress') {
      return attempt;
    }

    const submissions = await this.submissionRepository.getSubmissionsBySession(attempt.session_id);
    const tutorHistory = await this.tutorRepository.getHistoryBySessionId(attempt.session_id);
    const hintsUsed = tutorHistory.length;
    const hasAccepted = submissions.some((s) => s.verdict === 'Accepted');

    let outcome = 'unsuccessful';
    if (manualOutcome === 'abandoned') {
      outcome = 'abandoned';
    } else if (hasAccepted && hintsUsed === 0) {
      outcome = 'independent_success';
    } else if (hasAccepted && hintsUsed > 0) {
      outcome = 'assisted_success';
    }

    const updatedAttempt = await this.revisionRepository.updateAttempt(attemptId, {
      outcome,
      hints_used: hintsUsed,
      completed_at: new Date().toISOString(),
    });

    const schedule = await this.revisionRepository.getScheduleById(attempt.schedule_id);
    if (schedule) {
      if (outcome === 'independent_success') {
        const nextStage = schedule.current_stage + 1;
        if (nextStage >= REVISION_INTERVAL_DAYS.length) {
          await this.revisionRepository.updateSchedule(schedule.id, {
            status: 'completed',
            current_stage: schedule.current_stage,
            successful_reviews: schedule.successful_reviews + 1,
            last_reviewed_at: new Date().toISOString(),
          });
        } else {
          const nextDate = calculateNextReviewDate(nextStage);
          await this.revisionRepository.updateSchedule(schedule.id, {
            current_stage: nextStage,
            next_review_at: nextDate,
            successful_reviews: schedule.successful_reviews + 1,
            last_reviewed_at: new Date().toISOString(),
          });
        }
      } else if (outcome === 'assisted_success' || outcome === 'unsuccessful') {
        const rescheduleDate = calculateRescheduleDate();
        await this.revisionRepository.updateSchedule(schedule.id, {
          next_review_at: rescheduleDate,
          failed_reviews: schedule.failed_reviews + 1,
          last_reviewed_at: new Date().toISOString(),
        });
      }
    }

    await this.eventService.logEvent({
      eventKey: `rev_finish_${attemptId}`,
      userId,
      sessionId: attempt.session_id,
      problemId: attempt.problem_id,
      eventType: 'revision_completed',
      metadata: { attemptId, outcome, hintsUsed, stage: attempt.revision_stage },
    });

    return updatedAttempt;
  }

  async getRevisionHistory(userId, limit = 20, offset = 0) {
    return this.revisionRepository.getRevisionHistory(userId, limit, offset);
  }

  async getRevisionSummary(userId) {
    const summary = await this.revisionRepository.getRevisionSummary(userId);
    const totalFinalized = (summary.independent_successes || 0) + (summary.assisted_successes || 0) + (summary.unsuccessful_attempts || 0);
    const independentSuccessRate = totalFinalized > 0
      ? Number((((summary.independent_successes || 0) / totalFinalized) * 100).toFixed(1))
      : null;

    return {
      ...summary,
      totalFinalized,
      independentSuccessRate,
    };
  }
}

export const revisionService = new RevisionService();