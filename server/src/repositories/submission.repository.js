import { query } from '../config/db.js';

export class SubmissionRepository {
  async createSubmission({ sessionId, userId, problemId, requestId, codeSnapshot, language = 'python' }) {
    const res = await query(
      `INSERT INTO submissions
        (session_id, user_id, problem_id, request_id, code_snapshot, language, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'queued')
       RETURNING *`,
      [sessionId, userId, problemId, requestId, codeSnapshot, language]
    );
    return this.mapRow(res.rows[0]);
  }

  async getSubmissionById(id) {
    const res = await query(
      `SELECT * FROM submissions WHERE id = $1`,
      [id]
    );
    return this.mapRow(res.rows[0]);
  }

  async getSubmissionByRequestId(requestId) {
    const res = await query(
      `SELECT * FROM submissions WHERE request_id = $1`,
      [requestId]
    );
    return this.mapRow(res.rows[0]);
  }

  async updateSubmission(id, { status, verdict, passedTests, totalTests, runtimeMs, memoryKb, publicResults, errorMessage }) {
    const res = await query(
      `UPDATE submissions
       SET status = COALESCE($2, status),
           verdict = COALESCE($3, verdict),
           passed_tests = COALESCE($4, passed_tests),
           total_tests = COALESCE($5, total_tests),
           runtime_ms = COALESCE($6, runtime_ms),
           memory_kb = COALESCE($7, memory_kb),
           public_results = COALESCE($8, public_results),
           error_message = COALESCE($9, error_message),
           completed_at = CASE WHEN $2 IN ('completed', 'failed', 'timed_out') THEN NOW() ELSE completed_at END
       WHERE id = $1
       RETURNING *`,
      [
        id,
        status,
        verdict,
        passedTests,
        totalTests,
        runtimeMs,
        memoryKb,
        publicResults ? JSON.stringify(publicResults) : null,
        errorMessage,
      ]
    );
    return this.mapRow(res.rows[0]);
  }

  async getSubmissionsBySession(sessionId, limit = 20, offset = 0) {
    const res = await query(
      `SELECT id, session_id, user_id, problem_id, request_id, language, status, verdict,
              passed_tests, total_tests, runtime_ms, memory_kb, created_at, completed_at
       FROM submissions
       WHERE session_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [sessionId, limit, offset]
    );
    return res.rows.map(this.mapRow);
  }

  async getSubmissionsByProblem(userId, problemId, limit = 20, offset = 0) {
    const res = await query(
      `SELECT id, session_id, user_id, problem_id, request_id, language, status, verdict,
              passed_tests, total_tests, runtime_ms, memory_kb, created_at, completed_at
       FROM submissions
       WHERE user_id = $1 AND problem_id = $2
       ORDER BY created_at DESC
       LIMIT $3 OFFSET $4`,
      [userId, problemId, limit, offset]
    );
    return res.rows.map(this.mapRow);
  }

  mapRow(row) {
    if (!row) return null;
    return {
      id: row.id,
      sessionId: row.session_id,
      userId: row.user_id,
      problemId: row.problem_id,
      requestId: row.request_id,
      codeSnapshot: row.code_snapshot,
      language: row.language,
      status: row.status,
      verdict: row.verdict,
      passedTests: row.passed_tests,
      totalTests: row.total_tests,
      runtimeMs: row.runtime_ms,
      memoryKb: row.memory_kb,
      publicResults: row.public_results,
      errorMessage: row.error_message,
      createdAt: row.created_at,
      completedAt: row.completed_at,
    };
  }
}

export const submissionRepository = new SubmissionRepository();
