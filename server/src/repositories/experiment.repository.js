import { query } from '../config/db.js';

export class ExperimentRepository {
  async getExperimentByKey(key) {
    const res = await query(`SELECT * FROM experiments WHERE experiment_key = $1`, [key]);
    return res.rows[0] || null;
  }

  async getExperimentById(id) {
    const res = await query(`SELECT * FROM experiments WHERE id = $1`, [id]);
    return res.rows[0] || null;
  }

  async getAllExperiments() {
    const res = await query(`SELECT * FROM experiments ORDER BY created_at DESC`);
    return res.rows;
  }

  async createExperiment({ experimentKey, name, hypothesis, primaryMetric, configuration = {} }) {
    const res = await query(
      `INSERT INTO experiments (experiment_key, name, hypothesis, primary_metric, status, configuration, started_at)
       VALUES ($1, $2, $3, $4, 'active', $5, NOW())
       RETURNING *`,
      [experimentKey, name, hypothesis, primaryMetric, JSON.stringify(configuration)]
    );
    return res.rows[0];
  }

  async updateStatus(experimentId, status) {
    const res = await query(
      `UPDATE experiments SET status = $2 WHERE id = $1 RETURNING *`,
      [experimentId, status]
    );
    return res.rows[0] || null;
  }

  async getUserAssignment(experimentId, userId) {
    const res = await query(
      `SELECT ea.*, e.name as experiment_name, e.experiment_key, e.status as experiment_status
       FROM experiment_assignments ea
       JOIN experiments e ON e.id = ea.experiment_id
       WHERE ea.experiment_id = $1 AND ea.user_id = $2`,
      [experimentId, userId]
    );
    return res.rows[0] || null;
  }

  async getActiveUserAssignment(userId) {
    const res = await query(
      `SELECT ea.*, e.name as experiment_name, e.experiment_key
       FROM experiment_assignments ea
       JOIN experiments e ON e.id = ea.experiment_id
       WHERE ea.user_id = $1 AND ea.withdrawn_at IS NULL AND e.status = 'active'
       LIMIT 1`,
      [userId]
    );
    return res.rows[0] || null;
  }

  async createAssignment({ experimentId, userId, variant }) {
    const res = await query(
      `INSERT INTO experiment_assignments (experiment_id, user_id, variant, assigned_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (experiment_id, user_id) DO NOTHING
       RETURNING *`,
      [experimentId, userId, variant]
    );
    return res.rows[0] || null;
  }

  async recordExposure(assignmentId) {
    const res = await query(
      `UPDATE experiment_assignments
       SET first_exposed_at = COALESCE(first_exposed_at, NOW())
       WHERE id = $1
       RETURNING *`,
      [assignmentId]
    );
    return res.rows[0] || null;
  }

  async withdrawAssignment(experimentId, userId) {
    const res = await query(
      `UPDATE experiment_assignments
       SET withdrawn_at = NOW()
       WHERE experiment_id = $1 AND user_id = $2 AND withdrawn_at IS NULL
       RETURNING *`,
      [experimentId, userId]
    );
    return res.rows[0] || null;
  }

  async getExperimentParticipants(experimentId) {
    const res = await query(
      `SELECT ea.*, u.email
       FROM experiment_assignments ea
       JOIN users u ON u.id = ea.user_id
       WHERE ea.experiment_id = $1`,
      [experimentId]
    );
    return res.rows;
  }
}

export const experimentRepository = new ExperimentRepository();