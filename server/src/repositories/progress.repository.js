import { query } from '../config/db.js';

export class ProgressRepository {
  async getUserProblemProgress(userId, problemId) {
    const res = await query(
      `SELECT user_id, problem_id, status, first_solved_at, last_attempt_at, accepted_submissions
       FROM student_problem_progress
       WHERE user_id = $1 AND problem_id = $2`,
      [userId, problemId]
    );
    return this.mapRow(res.rows[0]);
  }

  async getUserAllProgress(userId) {
    const res = await query(
      `SELECT spp.problem_id, p.slug, p.title, spp.status, spp.first_solved_at, spp.last_attempt_at, spp.accepted_submissions
       FROM student_problem_progress spp
       JOIN problems p ON p.id = spp.problem_id
       WHERE spp.user_id = $1`,
      [userId]
    );
    return res.rows.map(row => ({
      problemId: row.problem_id,
      slug: row.slug,
      title: row.title,
      status: row.status,
      firstSolvedAt: row.first_solved_at,
      lastAttemptAt: row.last_attempt_at,
      acceptedSubmissions: row.accepted_submissions,
    }));
  }

  async recordAttempt(userId, problemId) {
    const res = await query(
      `INSERT INTO student_problem_progress (user_id, problem_id, status, last_attempt_at)
       VALUES ($1, $2, 'attempted', NOW())
       ON CONFLICT (user_id, problem_id)
       DO UPDATE SET last_attempt_at = NOW()
       RETURNING *`,
      [userId, problemId]
    );
    return this.mapRow(res.rows[0]);
  }

  async recordAccepted(userId, problemId) {
    const existing = await this.getUserProblemProgress(userId, problemId);
    const isFirstSolve = !existing || existing.status !== 'solved';

    const res = await query(
      `INSERT INTO student_problem_progress
        (user_id, problem_id, status, first_solved_at, last_attempt_at, accepted_submissions)
       VALUES ($1, $2, 'solved', NOW(), NOW(), 1)
       ON CONFLICT (user_id, problem_id)
       DO UPDATE SET status = 'solved',
                     first_solved_at = COALESCE(student_problem_progress.first_solved_at, NOW()),
                     last_attempt_at = NOW(),
                     accepted_submissions = student_problem_progress.accepted_submissions + 1
       RETURNING *`,
      [userId, problemId]
    );

    return {
      progress: this.mapRow(res.rows[0]),
      isFirstSolve,
    };
  }

  mapRow(row) {
    if (!row) return null;
    return {
      userId: row.user_id,
      problemId: row.problem_id,
      status: row.status,
      firstSolvedAt: row.first_solved_at,
      lastAttemptAt: row.last_attempt_at,
      acceptedSubmissions: row.accepted_submissions,
    };
  }
}

export const progressRepository = new ProgressRepository();
