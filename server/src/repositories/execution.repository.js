import { query } from '../config/db.js';

export class ExecutionRepository {
  async createJob({ sessionId, userId, problemId, requestId, jobType = 'run', codeSnapshot, language = 'python' }) {
    const res = await query(
      `INSERT INTO execution_jobs
        (session_id, user_id, problem_id, request_id, job_type, code_snapshot, language, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'queued')
       RETURNING id, session_id, user_id, problem_id, request_id, job_type, code_snapshot, language,
                 status, verdict, passed_tests, total_tests, results, error_message, runtime_ms, memory_kb,
                 created_at, completed_at`,
      [sessionId, userId, problemId, requestId, jobType, codeSnapshot, language]
    );
    return this.mapRow(res.rows[0]);
  }

  async getJobById(id) {
    const res = await query(
      `SELECT * FROM execution_jobs WHERE id = $1`,
      [id]
    );
    return this.mapRow(res.rows[0]);
  }

  async getJobByRequestId(requestId) {
    const res = await query(
      `SELECT * FROM execution_jobs WHERE request_id = $1`,
      [requestId]
    );
    return this.mapRow(res.rows[0]);
  }

  async updateJob(id, { status, verdict, passedTests, totalTests, results, errorMessage, runtimeMs, memoryKb }) {
    const res = await query(
      `UPDATE execution_jobs
       SET status = COALESCE($2, status),
           verdict = COALESCE($3, verdict),
           passed_tests = COALESCE($4, passed_tests),
           total_tests = COALESCE($5, total_tests),
           results = COALESCE($6, results),
           error_message = COALESCE($7, error_message),
           runtime_ms = COALESCE($8, runtime_ms),
           memory_kb = COALESCE($9, memory_kb),
           completed_at = CASE WHEN $2 IN ('completed', 'failed', 'timed_out') THEN NOW() ELSE completed_at END
       WHERE id = $1
       RETURNING *`,
      [
        id,
        status,
        verdict,
        passedTests,
        totalTests,
        results ? JSON.stringify(results) : null,
        errorMessage,
        runtimeMs,
        memoryKb,
      ]
    );
    return this.mapRow(res.rows[0]);
  }

  async getActiveJobsCountByUser(userId) {
    const res = await query(
      `SELECT COUNT(*)::int AS count
       FROM execution_jobs
       WHERE user_id = $1 AND status IN ('queued', 'running')`,
      [userId]
    );
    return res.rows[0]?.count || 0;
  }

  async getDailyJobCountByUser(userId) {
    const res = await query(
      `SELECT COUNT(*)::int AS count
       FROM execution_jobs
       WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '24 hours'`,
      [userId]
    );
    return res.rows[0]?.count || 0;
  }

  mapRow(row) {
    if (!row) return null;
    return {
      id: row.id,
      sessionId: row.session_id,
      userId: row.user_id,
      problemId: row.problem_id,
      requestId: row.request_id,
      jobType: row.job_type,
      codeSnapshot: row.code_snapshot,
      language: row.language,
      status: row.status,
      verdict: row.verdict,
      passedTests: row.passed_tests,
      totalTests: row.total_tests,
      results: row.results,
      errorMessage: row.error_message,
      runtimeMs: row.runtime_ms,
      memoryKb: row.memory_kb,
      createdAt: row.created_at,
      completedAt: row.completed_at,
    };
  }
}

export const executionRepository = new ExecutionRepository();
