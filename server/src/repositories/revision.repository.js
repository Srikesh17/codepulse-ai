import { query } from '../config/db.js';

export class RevisionRepository {
  async createSchedule({ userId, problemId, nextReviewAt }) {
    const res = await query(
      `INSERT INTO revision_schedules (user_id, problem_id, next_review_at, current_stage, status, created_at, updated_at)
       VALUES ($1, $2, $3, 0, 'active', NOW(), NOW())
       ON CONFLICT (user_id, problem_id) DO NOTHING
       RETURNING *`,
      [userId, problemId, nextReviewAt]
    );
    return res.rows[0] || null;
  }

  async getScheduleByProblem(userId, problemId) {
    const res = await query(
      `SELECT * FROM revision_schedules WHERE user_id = $1 AND problem_id = $2`,
      [userId, problemId]
    );
    return res.rows[0] || null;
  }

  async getScheduleById(scheduleId) {
    const res = await query(
      `SELECT rs.*, p.title as problem_title, p.slug as problem_slug, p.difficulty as problem_difficulty, p.topics as problem_topics
       FROM revision_schedules rs
       JOIN problems p ON p.id = rs.problem_id
       WHERE rs.id = $1`,
      [scheduleId]
    );
    return res.rows[0] || null;
  }

  async getDueSchedules(userId) {
    const res = await query(
      `SELECT rs.*, p.title as problem_title, p.slug as problem_slug, p.difficulty as problem_difficulty, p.topics as problem_topics
       FROM revision_schedules rs
       JOIN problems p ON p.id = rs.problem_id
       WHERE rs.user_id = $1 AND rs.status = 'active' AND rs.next_review_at <= NOW()
       ORDER BY rs.next_review_at ASC`,
      [userId]
    );
    return res.rows;
  }

  async getUpcomingSchedules(userId, limit = 10) {
    const res = await query(
      `SELECT rs.*, p.title as problem_title, p.slug as problem_slug, p.difficulty as problem_difficulty, p.topics as problem_topics
       FROM revision_schedules rs
       JOIN problems p ON p.id = rs.problem_id
       WHERE rs.user_id = $1 AND rs.status = 'active' AND rs.next_review_at > NOW()
       ORDER BY rs.next_review_at ASC
       LIMIT $2`,
      [userId, limit]
    );
    return res.rows;
  }

  async updateSchedule(scheduleId, fields) {
    const updates = [];
    const values = [scheduleId];
    let idx = 2;

    for (const [key, val] of Object.entries(fields)) {
      updates.push(`${key} = $${idx++}`);
      values.push(val);
    }
    updates.push(`updated_at = NOW()`);

    const res = await query(
      `UPDATE revision_schedules SET ${updates.join(', ')} WHERE id = $1 RETURNING *`,
      values
    );
    return res.rows[0] || null;
  }

  async createAttempt({ scheduleId, sessionId, revisionStage, scheduledAt }) {
    const res = await query(
      `INSERT INTO revision_attempts (schedule_id, session_id, revision_stage, scheduled_at, started_at, outcome)
       VALUES ($1, $2, $3, $4, NOW(), 'in_progress')
       RETURNING *`,
      [scheduleId, sessionId, revisionStage, scheduledAt]
    );
    return res.rows[0];
  }

  async getAttemptBySessionId(sessionId) {
    const res = await query(
      `SELECT * FROM revision_attempts WHERE session_id = $1`,
      [sessionId]
    );
    return res.rows[0] || null;
  }

  async getAttemptById(attemptId) {
    const res = await query(
      `SELECT ra.*, rs.user_id, rs.problem_id
       FROM revision_attempts ra
       JOIN revision_schedules rs ON rs.id = ra.schedule_id
       WHERE ra.id = $1`,
      [attemptId]
    );
    return res.rows[0] || null;
  }

  async updateAttempt(attemptId, fields) {
    const updates = [];
    const values = [attemptId];
    let idx = 2;

    for (const [key, val] of Object.entries(fields)) {
      updates.push(`${key} = $${idx++}`);
      values.push(val);
    }

    const res = await query(
      `UPDATE revision_attempts SET ${updates.join(', ')} WHERE id = $1 RETURNING *`,
      values
    );
    return res.rows[0] || null;
  }

  async getRevisionHistory(userId, limit = 20, offset = 0) {
    const res = await query(
      `SELECT ra.*, p.title as problem_title, p.slug as problem_slug, p.difficulty as problem_difficulty
       FROM revision_attempts ra
       JOIN revision_schedules rs ON rs.id = ra.schedule_id
       JOIN problems p ON p.id = rs.problem_id
       WHERE rs.user_id = $1 AND ra.outcome != 'in_progress'
       ORDER BY ra.completed_at DESC NULLS LAST
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    return res.rows;
  }

  async getRevisionSummary(userId) {
    const res = await query(
      `SELECT
         COUNT(DISTINCT rs.id)::int as total_schedules,
         COUNT(DISTINCT CASE WHEN rs.status = 'completed' THEN rs.id END)::int as completed_cycles,
         COUNT(DISTINCT CASE WHEN rs.status = 'active' AND rs.next_review_at <= NOW() THEN rs.id END)::int as due_now,
         COUNT(DISTINCT ra.id)::int as total_attempts,
         COUNT(DISTINCT CASE WHEN ra.outcome = 'independent_success' THEN ra.id END)::int as independent_successes,
         COUNT(DISTINCT CASE WHEN ra.outcome = 'assisted_success' THEN ra.id END)::int as assisted_successes,
         COUNT(DISTINCT CASE WHEN ra.outcome = 'unsuccessful' THEN ra.id END)::int as unsuccessful_attempts
       FROM revision_schedules rs
       LEFT JOIN revision_attempts ra ON ra.schedule_id = rs.id
       WHERE rs.user_id = $1`,
      [userId]
    );
    return res.rows[0] || {
      total_schedules: 0,
      completed_cycles: 0,
      due_now: 0,
      total_attempts: 0,
      independent_successes: 0,
      assisted_successes: 0,
      unsuccessful_attempts: 0,
    };
  }
}

export const revisionRepository = new RevisionRepository();