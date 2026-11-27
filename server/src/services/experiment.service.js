import { experimentRepository } from '../repositories/experiment.repository.js';
import { learningEventService } from './learningEvent.service.js';

export class ExperimentService {
  constructor(repo = experimentRepository, eventService = learningEventService) {
    this.experimentRepository = repo;
    this.eventService = eventService;
  }

  async getAvailableExperiments(userId) {
    const all = await this.experimentRepository.getAllExperiments();
    const active = all.filter((e) => e.status === 'active');
    const result = [];

    for (const exp of active) {
      const assignment = await this.experimentRepository.getUserAssignment(exp.id, userId);
      result.push({
        ...exp,
        userAssignment: assignment || null,
        isEnrolled: Boolean(assignment && !assignment.withdrawn_at),
      });
    }

    return result;
  }

  async enrollUser({ userId, experimentId, consentAccepted }) {
    if (!consentAccepted) {
      const err = new Error('Explicit consent is required to participate in the learning study.');
      err.status = 400;
      throw err;
    }

    const exp = await this.experimentRepository.getExperimentById(experimentId);
    if (!exp || exp.status !== 'active') {
      const err = new Error('Experiment is not active or not found.');
      err.status = 404;
      throw err;
    }

    const existing = await this.experimentRepository.getUserAssignment(experimentId, userId);
    if (existing) {
      if (existing.withdrawn_at) {
        const err = new Error('You previously withdrew from this study. Re-enrollment is not permitted to preserve study integrity.');
        err.status = 400;
        throw err;
      }
      return existing;
    }

    const variant = Math.random() < 0.5 ? 'socratic' : 'direct_concept';
    const assignment = await this.experimentRepository.createAssignment({
      experimentId,
      userId,
      variant,
    });

    await this.eventService.logEvent({
      eventKey: `exp_enroll_${experimentId}_${userId}`,
      userId,
      eventType: 'experiment_enrolled',
      metadata: { experimentId, variant },
    });

    return assignment;
  }

  async getUserAssignment({ userId, experimentId }) {
    return this.experimentRepository.getUserAssignment(experimentId, userId);
  }

  async getActiveEnforcedMode(userId) {
    const assignment = await this.experimentRepository.getActiveUserAssignment(userId);
    if (!assignment) return null;
    return assignment.variant;
  }

  async recordExposure({ userId, experimentId }) {
    const assignment = await this.experimentRepository.getUserAssignment(experimentId, userId);
    if (assignment && !assignment.first_exposed_at) {
      await this.experimentRepository.recordExposure(assignment.id);
      await this.eventService.logEvent({
        eventKey: `exp_exp_${experimentId}_${userId}`,
        userId,
        eventType: 'experiment_exposed',
        metadata: { experimentId, variant: assignment.variant },
      });
    }
  }

  async withdrawUser({ userId, experimentId }) {
    const updated = await this.experimentRepository.withdrawAssignment(experimentId, userId);
    if (!updated) {
      const err = new Error('Active experiment assignment not found.');
      err.status = 404;
      throw err;
    }

    await this.eventService.logEvent({
      eventKey: `exp_with_${experimentId}_${userId}`,
      userId,
      eventType: 'experiment_withdrawn',
      metadata: { experimentId },
    });

    return updated;
  }
}

export const experimentService = new ExperimentService();