import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { userRepository } from '../repositories/user.repository.js';

export const COOKIE_NAME = 'codepulse_token';

export async function requireAuth(req, res, next) {
  try {
    let token = req.cookies?.[COOKIE_NAME];
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required. No session found.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch (jwtErr) {
      return res.status(401).json({
        success: false,
        error: 'Session expired or invalid. Please log in again.',
      });
    }

    if (!decoded.sub) {
      return res.status(401).json({
        success: false,
        error: 'Invalid session payload.',
      });
    }

    const user = await userRepository.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'User account not found.',
      });
    }

    req.user = {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      avatarUrl: user.avatar_url,
      preferredLanguage: user.preferred_language,
      learningGoal: user.learning_goal,
      bio: user.bio,
      createdAt: user.created_at,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function verifyCsrfProtection(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  if (req.headers.authorization?.startsWith('Bearer ')) {
    return next();
  }

  const origin = req.headers.origin || req.headers.referer;
  const customHeader = req.headers['x-codepulse-client'] || req.headers['x-requested-with'];

  if (env.NODE_ENV === 'development') {
    return next();
  }

  if (customHeader) {
    return next();
  }

  if (origin && env.CLIENT_ORIGIN && !origin.startsWith(env.CLIENT_ORIGIN)) {
    return res.status(403).json({
      success: false,
      error: 'Cross-site request blocked by CSRF policy',
    });
  }

  next();
}
