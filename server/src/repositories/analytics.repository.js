import { query } from '../config/db.js';

export class AnalyticsRepository {
  async getOverviewMetrics(userId, startDate = null) {
    let dateFilter = '';
    const params = [userId];
    if (startDate) {
      dateFilter = ` AND s.created_at >= $2`;
      params.push(startDate);
    }

    const subRes = await query(
      `SELECT
         COUNT(DISTINCT CASE WHEN s.verdict = 'Accepted' THEN s.problem_id END)::int as problems_solved,
         COUNT(s.id)::int as evaluated_submissions,
         COUNT(CASE WHEN s.verdict = 'Accepted' THEN 1 END)::int as accepted_submissions
       FROM submissions s
       WHERE s.user_id = $1 ${dateFilter}`,
      params
    );

    const independentSolvesRes = await query(
      `WITH first_accepted AS (
         SELECT
           s.problem_id,
           s.session_id,
           MIN(s.created_at) as first_accepted_at
         FROM submissions s
         WHERE s.user_id = $1 AND s.verdict = 'Accepted' ${dateFilter}
         GROUP BY s.problem_id, s.session_id
       )
       SELECT
         COUNT(fa.problem_id)::int as total_first_solves,
         COUNT(CASE WHEN NOT EXISTS (
           SELECT 1 FROM tutor_interactions ti
           WHERE ti.session_id = fa.session_id
             AND ti.created_at < fa.first_accepted_at
         ) THEN 1 END)::int as independent_solves
       FROM first_accepted fa`,
      params
    );

    const hintsRes = await query(
      `SELECT
         COUNT(ti.id)::int as total_hints,
         COUNT(CASE WHEN ti.hint_level = 1 THEN 1 END)::int as level_1_hints,
         COUNT(CASE WHEN ti.hint_level = 2 THEN 1 END)::int as level_2_hints,
         COUNT(CASE WHEN ti.hint_level = 3 THEN 1 END)::int as level_3_hints
       FROM tutor_interactions ti
       JOIN practice_sessions ps ON ps.id = ti.session_id
       WHERE ps.user_id = $1 ${startDate ? ` AND ti.created_at >= $2` : ''}`,
      params
    );

    const practiceTimeRes = await query(
      `SELECT COALESCE(SUM(duration_seconds), 0)::int / 60 as active_minutes
       FROM active_practice_heartbeats
       WHERE user_id = $1 ${startDate ? ` AND recorded_at >= $2` : ''}`,
      params
    );

    const revRes = await query(
      `SELECT
         COUNT(DISTINCT ra.id)::int as total_revisions,
         COUNT(DISTINCT CASE WHEN ra.outcome = 'independent_success' THEN ra.id END)::int as independent_revisions
       FROM revision_attempts ra
       JOIN revision_schedules rs ON rs.id = ra.schedule_id
       WHERE rs.user_id = $1 AND ra.outcome != 'in_progress' ${startDate ? ` AND ra.completed_at >= $2` : ''}`,
      params
    );

    return {
      submissions: subRes.rows[0],
      independentSolves: independentSolvesRes.rows[0],
      hints: hintsRes.rows[0],
      practiceTime: practiceTimeRes.rows[0]?.active_minutes || 0,
      revisions: revRes.rows[0],
    };
  }

  async getTopicMetrics(userId, startDate = null) {
    let dateFilter = '';
    const params = [userId];
    if (startDate) {
      dateFilter = ` AND s.created_at >= $2`;
      params.push(startDate);
    }

    const res = await query(
      `WITH unnested_topics AS (
         SELECT
           s.id as submission_id,
           s.verdict,
           s.problem_id,
           s.session_id,
           s.created_at,
           unnest(p.topics) as topic
         FROM submissions s
         JOIN problems p ON p.id = s.problem_id
         WHERE s.user_id = $1 ${dateFilter}
       )
       SELECT
         topic,
         COUNT(DISTINCT problem_id)::int as problems_attempted,
         COUNT(DISTINCT CASE WHEN verdict = 'Accepted' THEN problem_id END)::int as problems_solved,
         COUNT(submission_id)::int as total_submissions,
         COUNT(CASE WHEN verdict = 'Accepted' THEN 1 END)::int as accepted_submissions
       FROM unnested_topics
       GROUP BY topic
       ORDER BY problems_solved DESC, problems_attempted DESC`,
      params
    );
    return res.rows;
  }

  async getDailyTrends(userId, days = 30) {
    const res = await query(
      `WITH date_series AS (
         SELECT generate_series(
           CURRENT_DATE - ($2::int - 1),
           CURRENT_DATE,
           '1 day'::interval
         )::date as day
       ),
       daily_subs AS (
         SELECT
           DATE(s.created_at) as day,
           COUNT(DISTINCT CASE WHEN s.verdict = 'Accepted' THEN s.problem_id END)::int as solved_count,
           COUNT(s.id)::int as total_subs,
           COUNT(CASE WHEN s.verdict = 'Accepted' THEN 1 END)::int as accepted_subs
         FROM submissions s
         WHERE s.user_id = $1 AND s.created_at >= CURRENT_DATE - ($2::int - 1)
         GROUP BY DATE(s.created_at)
       ),
       daily_time AS (
         SELECT
           DATE(recorded_at) as day,
           COALESCE(SUM(duration_seconds), 0)::int / 60 as minutes
         FROM active_practice_heartbeats
         WHERE user_id = $1 AND recorded_at >= CURRENT_DATE - ($2::int - 1)
         GROUP BY DATE(recorded_at)
       )
       SELECT
         ds.day,
         COALESCE(dsub.solved_count, 0)::int as solved_count,
         COALESCE(dsub.total_subs, 0)::int as total_submissions,
         COALESCE(dsub.accepted_subs, 0)::int as accepted_submissions,
         COALESCE(dt.minutes, 0)::int as practice_minutes
       FROM date_series ds
       LEFT JOIN daily_subs dsub ON dsub.day = ds.day
       LEFT JOIN daily_time dt ON dt.day = ds.day
       ORDER BY ds.day ASC`,
      [userId, days]
    );
    return res.rows;
  }
}

export const analyticsRepository = new AnalyticsRepository();