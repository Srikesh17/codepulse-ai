import { query } from '../config/db.js';

export class TestCaseRepository {
  async getPublicTestCasesByProblemId(problemId) {
    const res = await query(
      `SELECT id, problem_id, input_data, expected_output, visibility, comparator, display_order
       FROM problem_test_cases
       WHERE problem_id = $1 AND visibility = 'public'
       ORDER BY display_order ASC, created_at ASC`,
      [problemId]
    );
    return res.rows.map(this.mapRow);
  }

  async getAllTestCasesByProblemId(problemId) {
    const res = await query(
      `SELECT id, problem_id, input_data, expected_output, visibility, comparator, display_order
       FROM problem_test_cases
       WHERE problem_id = $1
       ORDER BY display_order ASC, created_at ASC`,
      [problemId]
    );
    return res.rows.map(this.mapRow);
  }

  async createTestCase({ problemId, inputData, expectedOutput, visibility = 'public', comparator = 'exact', displayOrder = 0 }) {
    const res = await query(
      `INSERT INTO problem_test_cases
        (problem_id, input_data, expected_output, visibility, comparator, display_order)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, problem_id, input_data, expected_output, visibility, comparator, display_order`,
      [problemId, JSON.stringify(inputData), JSON.stringify(expectedOutput), visibility, comparator, displayOrder]
    );
    return this.mapRow(res.rows[0]);
  }

  mapRow(row) {
    if (!row) return null;
    return {
      id: row.id,
      problemId: row.problem_id,
      inputData: row.input_data,
      expectedOutput: row.expected_output,
      visibility: row.visibility,
      comparator: row.comparator,
      displayOrder: row.display_order,
    };
  }
}

export const testCaseRepository = new TestCaseRepository();
