import { query } from '../config/db.js';

export class LearningEventRepository {
  async recordEvent({ eventKey, userId, sessionId = null, problemId = null, eventType, eventSource = 'server', metadata = {} }) {
    const res = await query(
      `INSERT INTO learning_events (event_key, user_id, session_id, problem_id, event_type, event_source, metadata, occurred_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       ON CONFLICT (event_key) DO UPDATE SET metadata = EXCLUDED.metadata
       RETURNING *`,
      [eventKey, userId, sessionId, problemId, eventType, eventSource, JSON.stringify(metadata)]
    );
    return res.rows[0];
  }

  async recordHeartbeat({ userId, sessionId, durationSeconds = 30 }) {
    const cappedDuration = Math.min(Math.max(durationSeconds, 5), 60);
    const res = await query(
      `INSERT INTO active_practice_heartbeats (user_id, session_id, duration_seconds, recorded_at)
       VALUES ($1, $2, $3, NOW())
       RETURNING *`,
      [userId, sessionId, cappedDuration]
    );
    return res.rows[0];
  }

  async getRecentHeartbeatMinutes(userId, startDate = null) {
    let sql = `SELECT COALESCE(SUM(duration_seconds), 0)::int / 60 AS minutes FROM active_practice_heartbeats WHERE user_id = $1`;
    const params = [userId];
    if (startDate) {
      sql += ` AND recorded_at >= $2`;
      params.push(startDate);
    }
    const res = await query(sql, params);
    return res.rows[0]?.minutes || 0;
  }

  async getUserEvents(userId, { eventTypes = [], startDate = null, endDate = null, limit = 50, offset = 0 } = {}) {
    let sql = `SELECT * FROM learning_events WHERE user_id = $1`;
    const params = [userId];
    let idx = 2;

    if (eventTypes.length > 0) {
      sql += ` AND event_type = ANY($${idx++})`;
      params.push(eventTypes);
    }
    if (startDate) {
      sql += ` AND occurred_at >= $${idx++}`;
      params.push(startDate);
    }
    if (endDate) {
      sql += ` AND occurred_at <= $${idx++}`;
      params.push(endDate);
    }

    sql += ` ORDER BY occurred_at DESC LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(limit, offset);

    const res = await query(sql, params);
    return res.rows;
  }
}

export const learningEventRepository = new LearningEventRepository();