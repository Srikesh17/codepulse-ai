import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('supabase')
    ? { rejectUnauthorized: false }
    : false,
});

export const TEST_CASES_DATA = {
  'two-sum': [
    { input: { args: [[2, 7, 11, 15], 9] }, expected: [0, 1], visibility: 'public', comparator: 'pair_sum', display_order: 1 },
    { input: { args: [[3, 2, 4], 6] }, expected: [1, 2], visibility: 'public', comparator: 'pair_sum', display_order: 2 },
    { input: { args: [[3, 3], 6] }, expected: [0, 1], visibility: 'public', comparator: 'pair_sum', display_order: 3 },
    { input: { args: [[-1, -2, -3, -4, -5], -8] }, expected: [2, 4], visibility: 'hidden', comparator: 'pair_sum', display_order: 4 },
    { input: { args: [[0, 4, 3, 0], 0] }, expected: [0, 3], visibility: 'hidden', comparator: 'pair_sum', display_order: 5 },
    { input: { args: [[1000000000, -1000000000], 0] }, expected: [0, 1], visibility: 'hidden', comparator: 'pair_sum', display_order: 6 },
    { input: { args: [[1, 5, 8, 12, 19, 25], 27] }, expected: [2, 4], visibility: 'hidden', comparator: 'pair_sum', display_order: 7 },
    { input: { args: [[3, 2, 95, 4, -3], 92] }, expected: [2, 4], visibility: 'hidden', comparator: 'pair_sum', display_order: 8 }
  ],
  'valid-parentheses': [
    { input: { args: ["()"] }, expected: true, visibility: 'public', comparator: 'exact', display_order: 1 },
    { input: { args: ["()[]{}"] }, expected: true, visibility: 'public', comparator: 'exact', display_order: 2 },
    { input: { args: ["(]"] }, expected: false, visibility: 'public', comparator: 'exact', display_order: 3 },
    { input: { args: ["([)]"] }, expected: false, visibility: 'hidden', comparator: 'exact', display_order: 4 },
    { input: { args: ["{[]}"] }, expected: true, visibility: 'hidden', comparator: 'exact', display_order: 5 },
    { input: { args: [""] }, expected: true, visibility: 'hidden', comparator: 'exact', display_order: 6 },
    { input: { args: ["["] }, expected: false, visibility: 'hidden', comparator: 'exact', display_order: 7 },
    { input: { args: ["((((((()))))))"] }, expected: true, visibility: 'hidden', comparator: 'exact', display_order: 8 },
    { input: { args: ["((((((())))))"] }, expected: false, visibility: 'hidden', comparator: 'exact', display_order: 9 }
  ],
  'best-time-to-buy-sell-stock': [
    { input: { args: [[7, 1, 5, 3, 6, 4]] }, expected: 5, visibility: 'public', comparator: 'exact', display_order: 1 },
    { input: { args: [[7, 6, 4, 3, 1]] }, expected: 0, visibility: 'public', comparator: 'exact', display_order: 2 },
    { input: { args: [[1, 2]] }, expected: 1, visibility: 'public', comparator: 'exact', display_order: 3 },
    { input: { args: [[2, 4, 1]] }, expected: 2, visibility: 'hidden', comparator: 'exact', display_order: 4 },
    { input: { args: [[3, 2, 6, 5, 0, 3]] }, expected: 4, visibility: 'hidden', comparator: 'exact', display_order: 5 },
    { input: { args: [[1]] }, expected: 0, visibility: 'hidden', comparator: 'exact', display_order: 6 },
    { input: { args: [[1, 2, 3, 4, 5]] }, expected: 4, visibility: 'hidden', comparator: 'exact', display_order: 7 },
    { input: { args: [[8, 9, 2, 5, 1, 4]] }, expected: 3, visibility: 'hidden', comparator: 'exact', display_order: 8 }
  ],
  'contains-duplicate': [
    { input: { args: [[1, 2, 3, 1]] }, expected: true, visibility: 'public', comparator: 'exact', display_order: 1 },
    { input: { args: [[1, 2, 3, 4]] }, expected: false, visibility: 'public', comparator: 'exact', display_order: 2 },
    { input: { args: [[1, 1, 1, 3, 3, 4, 3, 2, 4, 2]] }, expected: true, visibility: 'public', comparator: 'exact', display_order: 3 },
    { input: { args: [[99]] }, expected: false, visibility: 'hidden', comparator: 'exact', display_order: 4 },
    { input: { args: [[-1, -2, -3, -1]] }, expected: true, visibility: 'hidden', comparator: 'exact', display_order: 5 },
    { input: { args: [[0, 0]] }, expected: true, visibility: 'hidden', comparator: 'exact', display_order: 6 },
    { input: { args: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]] }, expected: false, visibility: 'hidden', comparator: 'exact', display_order: 7 },
    { input: { args: [[1000000000, 1000000000]] }, expected: true, visibility: 'hidden', comparator: 'exact', display_order: 8 }
  ],
  'valid-anagram': [
    { input: { args: ["anagram", "nagaram"] }, expected: true, visibility: 'public', comparator: 'exact', display_order: 1 },
    { input: { args: ["rat", "car"] }, expected: false, visibility: 'public', comparator: 'exact', display_order: 2 },
    { input: { args: ["a", "a"] }, expected: true, visibility: 'public', comparator: 'exact', display_order: 3 },
    { input: { args: ["ab", "a"] }, expected: false, visibility: 'hidden', comparator: 'exact', display_order: 4 },
    { input: { args: ["listen", "silent"] }, expected: true, visibility: 'hidden', comparator: 'exact', display_order: 5 },
    { input: { args: ["aabbcc", "abcabc"] }, expected: true, visibility: 'hidden', comparator: 'exact', display_order: 6 },
    { input: { args: ["aabbcc", "abcccb"] }, expected: false, visibility: 'hidden', comparator: 'exact', display_order: 7 },
    { input: { args: ["hello", "world"] }, expected: false, visibility: 'hidden', comparator: 'exact', display_order: 8 }
  ],
  'longest-substring-without-repeating': [
    { input: { args: ["abcabcbb"] }, expected: 3, visibility: 'public', comparator: 'exact', display_order: 1 },
    { input: { args: ["bbbbb"] }, expected: 1, visibility: 'public', comparator: 'exact', display_order: 2 },
    { input: { args: ["pwwkew"] }, expected: 3, visibility: 'public', comparator: 'exact', display_order: 3 },
    { input: { args: [""] }, expected: 0, visibility: 'hidden', comparator: 'exact', display_order: 4 },
    { input: { args: [" "] }, expected: 1, visibility: 'hidden', comparator: 'exact', display_order: 5 },
    { input: { args: ["au"] }, expected: 2, visibility: 'hidden', comparator: 'exact', display_order: 6 },
    { input: { args: ["dvdf"] }, expected: 3, visibility: 'hidden', comparator: 'exact', display_order: 7 },
    { input: { args: ["abba"] }, expected: 2, visibility: 'hidden', comparator: 'exact', display_order: 8 }
  ],
  'three-sum': [
    { input: { args: [[-1, 0, 1, 2, -1, -4]] }, expected: [[-1, -1, 2], [-1, 0, 1]], visibility: 'public', comparator: 'three_sum', display_order: 1 },
    { input: { args: [[0, 1, 1]] }, expected: [], visibility: 'public', comparator: 'three_sum', display_order: 2 },
    { input: { args: [[0, 0, 0]] }, expected: [[0, 0, 0]], visibility: 'public', comparator: 'three_sum', display_order: 3 },
    { input: { args: [[-2, 0, 1, 1, 2]] }, expected: [[-2, 0, 2], [-2, 1, 1]], visibility: 'hidden', comparator: 'three_sum', display_order: 4 },
    { input: { args: [[1, 2, -2, -1]] }, expected: [], visibility: 'hidden', comparator: 'three_sum', display_order: 5 },
    { input: { args: [[-4, -2, -2, -2, 0, 1, 2, 2, 2, 3, 3, 4, 4, 6, 6]] }, expected: [[-4, -2, 6], [-4, 0, 4], [-4, 1, 3], [-4, 2, 2], [-2, -2, 4], [-2, 0, 2]], visibility: 'hidden', comparator: 'three_sum', display_order: 6 },
    { input: { args: [[0, 0, 0, 0]] }, expected: [[0, 0, 0]], visibility: 'hidden', comparator: 'three_sum', display_order: 7 },
    { input: { args: [[-1, 0, 1]] }, expected: [[-1, 0, 1]], visibility: 'hidden', comparator: 'three_sum', display_order: 8 }
  ],
  'binary-search': [
    { input: { args: [[-1, 0, 3, 5, 9, 12], 9] }, expected: 4, visibility: 'public', comparator: 'exact', display_order: 1 },
    { input: { args: [[-1, 0, 3, 5, 9, 12], 2] }, expected: -1, visibility: 'public', comparator: 'exact', display_order: 2 },
    { input: { args: [[5], 5] }, expected: 0, visibility: 'public', comparator: 'exact', display_order: 3 },
    { input: { args: [[5], -5] }, expected: -1, visibility: 'hidden', comparator: 'exact', display_order: 4 },
    { input: { args: [[2, 5], 5] }, expected: 1, visibility: 'hidden', comparator: 'exact', display_order: 5 },
    { input: { args: [[2, 5], 2] }, expected: 0, visibility: 'hidden', comparator: 'exact', display_order: 6 },
    { input: { args: [[-10, -5, 0, 3, 7, 9, 12, 15, 20], 15] }, expected: 7, visibility: 'hidden', comparator: 'exact', display_order: 7 },
    { input: { args: [[-10, -5, 0, 3, 7, 9, 12, 15, 20], -10] }, expected: 0, visibility: 'hidden', comparator: 'exact', display_order: 8 }
  ],
  'climbing-stairs': [
    { input: { args: [2] }, expected: 2, visibility: 'public', comparator: 'exact', display_order: 1 },
    { input: { args: [3] }, expected: 3, visibility: 'public', comparator: 'exact', display_order: 2 },
    { input: { args: [1] }, expected: 1, visibility: 'public', comparator: 'exact', display_order: 3 },
    { input: { args: [4] }, expected: 5, visibility: 'hidden', comparator: 'exact', display_order: 4 },
    { input: { args: [5] }, expected: 8, visibility: 'hidden', comparator: 'exact', display_order: 5 },
    { input: { args: [10] }, expected: 89, visibility: 'hidden', comparator: 'exact', display_order: 6 },
    { input: { args: [20] }, expected: 10946, visibility: 'hidden', comparator: 'exact', display_order: 7 },
    { input: { args: [35] }, expected: 14930352, visibility: 'hidden', comparator: 'exact', display_order: 8 }
  ],
  'maximum-subarray': [
    { input: { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]] }, expected: 6, visibility: 'public', comparator: 'exact', display_order: 1 },
    { input: { args: [[1]] }, expected: 1, visibility: 'public', comparator: 'exact', display_order: 2 },
    { input: { args: [[5, 4, -1, 7, 8]] }, expected: 23, visibility: 'public', comparator: 'exact', display_order: 3 },
    { input: { args: [[-1]] }, expected: -1, visibility: 'hidden', comparator: 'exact', display_order: 4 },
    { input: { args: [[-2, -1]] }, expected: -1, visibility: 'hidden', comparator: 'exact', display_order: 5 },
    { input: { args: [[-1, -2, -3, -4]] }, expected: -1, visibility: 'hidden', comparator: 'exact', display_order: 6 },
    { input: { args: [[1, 2, 3, 4]] }, expected: 10, visibility: 'hidden', comparator: 'exact', display_order: 7 },
    { input: { args: [[-2, 1]] }, expected: 1, visibility: 'hidden', comparator: 'exact', display_order: 8 }
  ],
  'merge-intervals': [
    { input: { args: [[[1, 3], [2, 6], [8, 10], [15, 18]]] }, expected: [[1, 6], [8, 10], [15, 18]], visibility: 'public', comparator: 'exact', display_order: 1 },
    { input: { args: [[[1, 4], [4, 5]]] }, expected: [[1, 5]], visibility: 'public', comparator: 'exact', display_order: 2 },
    { input: { args: [[[1, 4]]] }, expected: [[1, 4]], visibility: 'public', comparator: 'exact', display_order: 3 },
    { input: { args: [[[1, 4], [0, 4]]] }, expected: [[0, 4]], visibility: 'hidden', comparator: 'exact', display_order: 4 },
    { input: { args: [[[1, 4], [2, 3]]] }, expected: [[1, 4]], visibility: 'hidden', comparator: 'exact', display_order: 5 },
    { input: { args: [[[2, 3], [4, 5], [6, 7], [8, 9], [1, 10]]] }, expected: [[1, 10]], visibility: 'hidden', comparator: 'exact', display_order: 6 },
    { input: { args: [[[1, 4], [0, 2], [3, 5]]] }, expected: [[0, 5]], visibility: 'hidden', comparator: 'exact', display_order: 7 },
    { input: { args: [[[2, 3], [2, 2], [3, 3], [1, 3], [5, 7], [2, 2], [4, 6]]] }, expected: [[1, 3], [4, 7]], visibility: 'hidden', comparator: 'exact', display_order: 8 }
  ],
  'invert-binary-tree': [
    { input: { args: [[4, 2, 7, 1, 3, 6, 9]] }, expected: [4, 7, 2, 9, 6, 3, 1], visibility: 'public', comparator: 'tree', display_order: 1 },
    { input: { args: [[2, 1, 3]] }, expected: [2, 3, 1], visibility: 'public', comparator: 'tree', display_order: 2 },
    { input: { args: [[]] }, expected: [], visibility: 'public', comparator: 'tree', display_order: 3 },
    { input: { args: [[1]] }, expected: [1], visibility: 'hidden', comparator: 'tree', display_order: 4 },
    { input: { args: [[1, 2]] }, expected: [1, null, 2], visibility: 'hidden', comparator: 'tree', display_order: 5 },
    { input: { args: [[1, null, 2]] }, expected: [1, 2], visibility: 'hidden', comparator: 'tree', display_order: 6 },
    { input: { args: [[5, 3, 8, 1, 4, 7, 9]] }, expected: [5, 8, 3, 9, 7, 4, 1], visibility: 'hidden', comparator: 'tree', display_order: 7 },
    { input: { args: [[1, 2, 3, 4, 5]] }, expected: [1, 3, 2, null, null, 5, 4], visibility: 'hidden', comparator: 'tree', display_order: 8 }
  ],
  'coin-change': [
    { input: { args: [[1, 5, 11], 15] }, expected: 3, visibility: 'public', comparator: 'exact', display_order: 1 },
    { input: { args: [[2], 3] }, expected: -1, visibility: 'public', comparator: 'exact', display_order: 2 },
    { input: { args: [[1], 0] }, expected: 0, visibility: 'public', comparator: 'exact', display_order: 3 },
    { input: { args: [[1], 2] }, expected: 2, visibility: 'hidden', comparator: 'exact', display_order: 4 },
    { input: { args: [[1, 2, 5], 11] }, expected: 3, visibility: 'hidden', comparator: 'exact', display_order: 5 },
    { input: { args: [[186, 419, 83, 408], 6249] }, expected: 20, visibility: 'hidden', comparator: 'exact', display_order: 6 },
    { input: { args: [[2, 5, 10, 1], 27] }, expected: 4, visibility: 'hidden', comparator: 'exact', display_order: 7 },
    { input: { args: [[3, 7], 11] }, expected: -1, visibility: 'hidden', comparator: 'exact', display_order: 8 }
  ]
};

async function seedTestCases() {
  const client = await pool.connect();
  try {
    const problemsRes = await client.query('SELECT id, slug FROM problems');
    const slugToId = new Map(problemsRes.rows.map(r => [r.slug, r.id]));

    let totalInserted = 0;
    for (const [slug, cases] of Object.entries(TEST_CASES_DATA)) {
      const problemId = slugToId.get(slug);
      if (!problemId) continue;

      for (const tc of cases) {
        const res = await client.query(
          `INSERT INTO problem_test_cases
            (problem_id, input_data, expected_output, visibility, comparator, display_order)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING id`,
          [
            problemId,
            JSON.stringify(tc.input),
            JSON.stringify(tc.expected),
            tc.visibility,
            tc.comparator,
            tc.display_order
          ]
        );
        if (res.rowCount > 0) totalInserted++;
      }
    }
    console.log(`Seeded ${totalInserted} test cases across ${Object.keys(TEST_CASES_DATA).length} problems.`);
  } finally {
    client.release();
    await pool.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seedTestCases().catch((err) => {
    console.error('Failed to seed test cases:', err.message);
    process.exit(1);
  });
}
