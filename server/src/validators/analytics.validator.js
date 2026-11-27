import { z } from 'zod';

export const analyticsRangeSchema = z.object({
  range: z.enum(['7d', '30d', '90d', 'all']).default('30d'),
});

export const heartbeatSchema = z.object({
  sessionId: z.string().min(1).max(100),
});

export const revisionStartSchema = z.object({
  scheduleId: z.string().min(1).max(100),
});

export const revisionFinishSchema = z.object({
  outcome: z.enum(['abandoned']).optional(),
});

export const goalUpdateSchema = z.object({
  targetProblems: z.number().int().min(1).max(50),
  targetMinutes: z.number().int().min(5).max(480),
  targetRevisions: z.number().int().min(0).max(50),
});

export const experimentEnrollSchema = z.object({
  consentAccepted: z.boolean().refine((val) => val === true, 'Explicit consent is required'),
});