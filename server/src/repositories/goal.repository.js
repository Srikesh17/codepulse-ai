import { query } from '../config/db.js';

export class GoalRepository {
  async getGoalsByUserId(userId) {
    const res = await query(`SELECT * FROM daily_goals WHERE user_id = $1`, [userId]);
    return res.rows[0] || null;
  }

  async upsertGoals(userId, { targetProblems = 2, targetMinutes = 30, targetRevisions = 1 }) {
    const res = await query(
      `INSERT INTO daily_goals (user_id, target_problems, target_minutes, target_revisions, updated_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (user_id)
       DO UPDATE SET
         target_problems = EXCLUDED.target_problems,
         target_minutes = EXCLUDED.target_minutes,
         target_revisions = EXCLUDED.target_revisions,
         updated_at = NOW()
       RETURNING *`,
      [userId, targetProblems, targetMinutes, targetRevisions]
    );
    return res.rows[0];
  }

  async getTodayProgress(userId) {
    const res = await query(
      `SELECT
         (SELECT COUNT(DISTINCT s.problem_id)::int
          FROM submissions s
          WHERE s.user_id = $1 AND s.verdict = 'Accepted' AND DATE(s.created_at) = CURRENT_DATE) as problems_solved_today,
         (SELECT COALESCE(SUM(duration_seconds), 0)::int / 60
          FROM active_practice_heartbeats
          WHERE user_id = $1 AND DATE(recorded_at) = CURRENT_DATE) as practice_minutes_today,
         (SELECT COUNT(ra.id)::int
          FROM revision_attempts ra
          JOIN revision_schedules rs ON rs.id = ra.schedule_id
          WHERE rs.user_id = $1 AND ra.outcome != 'in_progress' AND DATE(ra.completed_at) = CURRENT_DATE) as revisions_completed_today`,
      [userId]
    );
    return res.rows[0] || {
      problems_solved_today: 0,
      practice_minutes_today: 0,
      revisions_completed_today: 0,
    };
  }
}

export const goalRepository = new GoalRepository();