import { query, getClient } from '../config/db.js';

export class TutorRepository {
  async findSessionState(sessionId) {
    const res = await query(
      `SELECT session_id, highest_unlocked_level, total_hints, updated_at
       FROM tutor_session_state
       WHERE session_id = $1`,
      [sessionId]
    );
    return res.rows[0] || null;
  }

  async upsertSessionState(sessionId, highestUnlockedLevel, totalHints) {
    const res = await query(
      `INSERT INTO tutor_session_state (session_id, highest_unlocked_level, total_hints, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (session_id)
       DO UPDATE SET highest_unlocked_level = GREATEST(tutor_session_state.highest_unlocked_level, EXCLUDED.highest_unlocked_level),
                     total_hints = tutor_session_state.total_hints + 1,
                     updated_at = NOW()
       RETURNING *`,
      [sessionId, highestUnlockedLevel, totalHints]
    );
    return res.rows[0];
  }

  async findByRequestId(requestId) {
    const res = await query(
      `SELECT * FROM tutor_interactions WHERE request_id = $1`,
      [requestId]
    );
    return res.rows[0] || null;
  }

  async saveInteraction({
    sessionId,
    requestId,
    mode,
    hintLevel,
    studentMessage,
    codeSnapshot,
    response,
    responseSource,
    modelName = null,
    promptVersion = '1.0',
    guardrailStatus = 'passed',
    inputTokens = null,
    outputTokens = null,
    latencyMs = null,
  }) {
    const res = await query(
      `INSERT INTO tutor_interactions (
        session_id, request_id, mode, hint_level, student_message,
        code_snapshot, response, response_source, model_name,
        prompt_version, guardrail_status, input_tokens, output_tokens,
        latency_ms, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())
      RETURNING *`,
      [
        sessionId,
        requestId,
        mode,
        hintLevel,
        studentMessage,
        codeSnapshot,
        JSON.stringify(response),
        responseSource,
        modelName,
        promptVersion,
        guardrailStatus,
        inputTokens,
        outputTokens,
        latencyMs,
      ]
    );
    return res.rows[0];
  }

  async getHistoryBySessionId(sessionId, limit = 20) {
    const res = await query(
      `SELECT id, session_id, request_id, mode, hint_level, student_message,
              response, response_source, created_at
       FROM tutor_interactions
       WHERE session_id = $1
       ORDER BY created_at ASC
       LIMIT $2`,
      [sessionId, limit]
    );
    return res.rows;
  }

  async getDailyHintCount(userId) {
    const res = await query(
      `SELECT COUNT(*)::int AS count
       FROM tutor_interactions ti
       JOIN practice_sessions ps ON ps.id = ti.session_id
       WHERE ps.user_id = $1
         AND ti.created_at >= NOW() - INTERVAL '24 hours'`,
      [userId]
    );
    return res.rows[0]?.count || 0;
  }
}

export const tutorRepository = new TutorRepository();
