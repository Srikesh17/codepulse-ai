import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('3001').transform(v => parseInt(v, 10)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters long').default('codepulse-ai-dev-jwt-secret-key-32chars!'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_SECURE: z.string().default('false').transform(v => v === 'true'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
  GEMINI_TIMEOUT_MS: z.string().default('30000').transform(v => parseInt(v, 10)),
  TUTOR_MAX_OUTPUT_TOKENS: z.string().default('600').transform(v => parseInt(v, 10)),
  TUTOR_RATE_LIMIT_PER_MINUTE: z.string().default('5').transform(v => parseInt(v, 10)),
  TUTOR_DAILY_HINT_LIMIT: z.string().default('50').transform(v => parseInt(v, 10)),
  TUTOR_MAX_MESSAGE_LENGTH: z.string().default('2000').transform(v => parseInt(v, 10)),
  TUTOR_MAX_CODE_LENGTH: z.string().default('15000').transform(v => parseInt(v, 10)),
});

const parsed = envSchema.safeParse(process.env);

export const env = parsed.success ? parsed.data : {
  PORT: parseInt(process.env.PORT || '3001', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET || 'codepulse-ai-dev-jwt-secret-key-32chars!',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  COOKIE_SAMESITE: process.env.COOKIE_SAMESITE || 'lax',
  COOKIE_SECURE: process.env.COOKIE_SECURE === 'true',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  GEMINI_TIMEOUT_MS: parseInt(process.env.GEMINI_TIMEOUT_MS || '30000', 10),
  TUTOR_MAX_OUTPUT_TOKENS: parseInt(process.env.TUTOR_MAX_OUTPUT_TOKENS || '600', 10),
  TUTOR_RATE_LIMIT_PER_MINUTE: parseInt(process.env.TUTOR_RATE_LIMIT_PER_MINUTE || '5', 10),
  TUTOR_DAILY_HINT_LIMIT: parseInt(process.env.TUTOR_DAILY_HINT_LIMIT || '50', 10),
  TUTOR_MAX_MESSAGE_LENGTH: parseInt(process.env.TUTOR_MAX_MESSAGE_LENGTH || '2000', 10),
  TUTOR_MAX_CODE_LENGTH: parseInt(process.env.TUTOR_MAX_CODE_LENGTH || '15000', 10),
};
