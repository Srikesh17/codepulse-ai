import rateLimit from 'express-rate-limit';
import { tutorRepository } from '../repositories/tutor.repository.js';
import { env } from '../config/env.js';

export const tutorPerMinuteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.TUTOR_RATE_LIMIT_PER_MINUTE || 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || req.ip,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: 'You have reached the limit of 5 hint requests per minute. Please take a moment to reflect before asking again.',
    });
  },
});

export async function tutorDailyQuotaMiddleware(req, res, next) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next();
    }

    const maxDaily = env.TUTOR_DAILY_HINT_LIMIT || 50;
    const dailyCount = await tutorRepository.getDailyHintCount(userId);

    if (dailyCount >= maxDaily) {
      return res.status(429).json({
        success: false,
        error: `Daily limit of ${maxDaily} hints reached. Your quota will reset after 24 hours.`,
      });
    }

    next();
  } catch (err) {
    next(err);
  }
}
