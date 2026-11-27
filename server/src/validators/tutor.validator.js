import { z } from 'zod';

export const askHintSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required').max(100),
  message: z.string().max(2000, 'Message cannot exceed 2000 characters').default(''),
  code: z.string().max(15000, 'Code cannot exceed 15000 characters').default(''),
  hintLevel: z.number().int().min(1).max(3).default(1),
  mode: z.enum(['socratic', 'direct_concept']).default('socratic'),
  requestId: z.string().min(1, 'Request ID is required').max(100),
  executionId: z.string().uuid().optional(),
  submissionId: z.string().uuid().optional(),
});

export const geminiResponseSchema = z.object({
  hint: z.string().min(3).max(1200),
  guidingQuestion: z.string().max(400).nullable().optional(),
  concepts: z.array(z.string().max(80)).max(6).default([]),
  nextAction: z.string().min(2).max(400),
  suspectedIssue: z.string().max(400).nullable().optional(),
});
