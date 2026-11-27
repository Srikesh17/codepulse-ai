import { query } from '../config/db.js';

export class StatisticsRepository {
  async getStatsByUserId(userId) {
    const res = await query(
      `SELECT user_id, problems_solved, total_attempts, hints_used, current_streak, last_practice_date, updated_at
       FROM student_statistics
       WHERE user_id = $1`,
      [userId]
    );

    if (res.rows.length === 0) {
      return {
        problemsSolved: 0,
        totalAttempts: 0,
        hintsUsed: 0,
        currentStreak: 0,
        lastPracticeDate: null,
      };
    }

    const row = res.rows[0];
    return {
      problemsSolved: row.problems_solved,
      totalAttempts: row.total_attempts,
      hintsUsed: row.hints_used,
      currentStreak: row.current_streak,
      lastPracticeDate: row.last_practice_date,
    };
  }

  async incrementTotalAttempts(userId) {
    const res = await query(
      `INSERT INTO student_statistics (user_id, total_attempts, last_practice_date)
       VALUES ($1, 1, CURRENT_DATE)
       ON CONFLICT (user_id)
       DO UPDATE SET total_attempts = student_statistics.total_attempts + 1,
                     last_practice_date = CURRENT_DATE,
                     updated_at = NOW()
       RETURNING user_id, problems_solved, total_attempts, hints_used, current_streak`,
      [userId]
    );
    return res.rows[0];
  }

  async incrementHintsUsed(userId) {
    const res = await query(
      `INSERT INTO student_statistics (user_id, hints_used)
       VALUES ($1, 1)
       ON CONFLICT (user_id)
       DO UPDATE SET hints_used = student_statistics.hints_used + 1,
                     updated_at = NOW()
       RETURNING user_id, problems_solved, total_attempts, hints_used, current_streak`,
      [userId]
    );
    return res.rows[0];
  }

  async incrementProblemsSolved(userId) {
    const res = await query(
      `INSERT INTO student_statistics (user_id, problems_solved, last_practice_date)
       VALUES ($1, 1, CURRENT_DATE)
       ON CONFLICT (user_id)
       DO UPDATE SET problems_solved = student_statistics.problems_solved + 1,
                     last_practice_date = CURRENT_DATE,
                     current_streak = CASE
                       WHEN student_statistics.last_practice_date = CURRENT_DATE - 1 THEN student_statistics.current_streak + 1
                       WHEN student_statistics.last_practice_date = CURRENT_DATE THEN student_statistics.current_streak
                       ELSE 1
                     END,
                     updated_at = NOW()
       RETURNING user_id, problems_solved, total_attempts, hints_used, current_streak`,
      [userId]
    );
    return res.rows[0];
  }
}

export const statisticsRepository = new StatisticsRepository();
