import { experimentRepository } from '../repositories/experiment.repository.js';
import { query } from '../config/db.js';
import { compareTwoProportions, calculateProportionStats } from '../utils/statisticalAnalysis.js';

export class ExperimentAnalysisService {
  constructor(repo = experimentRepository) {
    this.experimentRepository = repo;
  }

  async getExperimentResults(experimentId) {
    const exp = await this.experimentRepository.getExperimentById(experimentId);
    if (!exp) {
      const err = new Error('Experiment not found.');
      err.status = 404;
      throw err;
    }

    const participantsRes = await query(
      `SELECT
         variant,
         COUNT(*)::int as assigned_count,
         COUNT(first_exposed_at)::int as exposed_count,
         COUNT(withdrawn_at)::int as withdrawn_count
       FROM experiment_assignments
       WHERE experiment_id = $1
       GROUP BY variant`,
      [experimentId]
    );

    const counts = {
      socratic: { assigned: 0, exposed: 0, withdrawn: 0 },
      direct_concept: { assigned: 0, exposed: 0, withdrawn: 0 },
    };

    participantsRes.rows.forEach((r) => {
      if (counts[r.variant]) {
        counts[r.variant] = {
          assigned: r.assigned_count,
          exposed: r.exposed_count,
          withdrawn: r.withdrawn_count,
        };
      }
    });

    const day7OutcomesRes = await query(
      `SELECT
         ea.variant,
         COUNT(DISTINCT ra.id)::int as total_day7_reviews,
         COUNT(DISTINCT CASE WHEN ra.outcome = 'independent_success' THEN ra.id END)::int as successful_day7_reviews
       FROM experiment_assignments ea
       JOIN revision_schedules rs ON rs.user_id = ea.user_id
       JOIN revision_attempts ra ON ra.schedule_id = rs.id
       WHERE ea.experiment_id = $1
         AND ea.withdrawn_at IS NULL
         AND ra.revision_stage = 2
         AND ra.outcome != 'in_progress'
       GROUP BY ea.variant`,
      [experimentId]
    );

    let socSuccess = 0;
    let socTotal = 0;
    let dcSuccess = 0;
    let dcTotal = 0;

    day7OutcomesRes.rows.forEach((r) => {
      if (r.variant === 'socratic') {
        socSuccess = r.successful_day7_reviews;
        socTotal = r.total_day7_reviews;
      } else if (r.variant === 'direct_concept') {
        dcSuccess = r.successful_day7_reviews;
        dcTotal = r.total_day7_reviews;
      }
    });

    const primaryComparison = compareTwoProportions({
      successesA: socSuccess,
      totalA: socTotal,
      successesB: dcSuccess,
      totalB: dcTotal,
    });

    const hintMetricsRes = await query(
      `SELECT
         ea.variant,
         COUNT(ti.id)::int as total_hints,
         COUNT(DISTINCT ti.session_id)::int as hint_sessions
       FROM experiment_assignments ea
       JOIN practice_sessions ps ON ps.user_id = ea.user_id
       JOIN tutor_interactions ti ON ti.session_id = ps.id
       WHERE ea.experiment_id = $1 AND ea.withdrawn_at IS NULL
       GROUP BY ea.variant`,
      [experimentId]
    );

    const hintUsage = { socratic: 0, direct_concept: 0 };
    hintMetricsRes.rows.forEach((r) => {
      if (r.hint_sessions > 0) {
        hintUsage[r.variant] = Number((r.total_hints / r.hint_sessions).toFixed(2));
      }
    });

    return {
      experiment: exp,
      participants: counts,
      primaryMetric: {
        name: 'Day 7 Independent Revision Success Rate',
        comparison: primaryComparison,
      },
      secondaryMetrics: {
        averageHintsPerSession: hintUsage,
      },
      statusNotes: primaryComparison.hasSufficientData
        ? 'Sample size is sufficient for basic inferential comparison.'
        : 'Insufficient evidence to determine a better-performing teaching strategy (minimum 30 observations per variant recommended).',
    };
  }
}

export const experimentAnalysisService = new ExperimentAnalysisService();