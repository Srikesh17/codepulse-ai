import { env } from './env.js';

export const executionConfig = {
  provider: env.EXECUTION_PROVIDER || 'judge0',
  judge0: {
    apiUrl: env.JUDGE0_API_URL || 'https://judge0-ce.p.rapidapi.com',
    apiKey: env.JUDGE0_API_KEY || '',
    pythonLanguageId: parseInt(env.JUDGE0_PYTHON_LANGUAGE_ID || '71', 10),
  },
  limits: {
    cpuLimitSeconds: env.EXECUTION_CPU_LIMIT_SECONDS || 2,
    wallLimitSeconds: env.EXECUTION_WALL_LIMIT_SECONDS || 5,
    memoryLimitKb: env.EXECUTION_MEMORY_LIMIT_KB || 131072,
    maxCodeLength: env.EXECUTION_MAX_CODE_LENGTH || 20000,
    maxInputBytes: env.EXECUTION_MAX_INPUT_BYTES || 10240,
    maxOutputBytes: env.EXECUTION_MAX_OUTPUT_BYTES || 16384,
    rateLimitPerMinute: env.EXECUTION_RATE_LIMIT_PER_MINUTE || 10,
    dailyJobLimit: env.EXECUTION_DAILY_JOB_LIMIT || 100,
    maxConcurrentJobs: env.EXECUTION_MAX_CONCURRENT_JOBS || 2,
    pollIntervalMs: env.EXECUTION_POLL_INTERVAL_MS || 1500,
    jobTimeoutMs: env.EXECUTION_JOB_TIMEOUT_MS || 120000,
  },
};
