import { z } from 'zod';
import { executionConfig } from '../config/execution.js';

export const runExecutionSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required').max(100),
  code: z.string().min(1, 'Code cannot be empty').max(executionConfig.limits.maxCodeLength, `Code exceeds limit of ${executionConfig.limits.maxCodeLength} characters`),
  language: z.enum(['python']).default('python'),
  requestId: z.string().min(1, 'Request ID is required').max(100),
});

export const customExecutionSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required').max(100),
  code: z.string().min(1, 'Code cannot be empty').max(executionConfig.limits.maxCodeLength, `Code exceeds limit of ${executionConfig.limits.maxCodeLength} characters`),
  inputArgs: z.array(z.any()).max(20, 'Too many input arguments'),
  language: z.enum(['python']).default('python'),
  requestId: z.string().min(1, 'Request ID is required').max(100),
});
