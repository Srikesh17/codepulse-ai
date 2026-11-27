import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { checkDatabaseHealth } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import problemRoutes from './routes/problem.routes.js';
import sessionRoutes from './routes/session.routes.js';
import tutorRoutes from './routes/tutor.routes.js';
import executionRoutes from './routes/execution.routes.js';
import submissionRoutes from './routes/submission.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import revisionRoutes from './routes/revision.routes.js';
import experimentRoutes from './routes/experiment.routes.js';
import adminExperimentRoutes from './routes/adminExperiment.routes.js';
import goalRoutes from './routes/goal.routes.js';
import recommendationRoutes from './routes/recommendation.routes.js';
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: env.NODE_ENV === 'production',
      crossOriginEmbedderPolicy: false,
    })
  );

  const allowedOrigins = [
    env.CLIENT_ORIGIN,
    'http://localhost:5173',
    'http://localhost:3000',
    'https://codepulse-ai.vercel.app',
  ].filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);

        const isAllowed = allowedOrigins.some((allowed) => {
          if (allowed.includes('*')) {
            const regex = new RegExp(`^${allowed.replace('*', '.*')}$`);
            return regex.test(origin);
          }
          return allowed === origin;
        });

        if (isAllowed || origin.endsWith('.vercel.app') || origin.includes('localhost')) {
          callback(null, true);
        } else {
          callback(new Error(`CORS error: Origin ${origin} not allowed.`));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'X-CodePulse-Client',
      ],
      exposedHeaders: ['Set-Cookie'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', async (req, res) => {
    const dbHealth = await checkDatabaseHealth();
    const isHealthy = dbHealth.status === 'connected' || dbHealth.status === 'unconfigured';

    res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? 'healthy' : 'degraded',
      service: 'codepulse-ai-server',
      version: '1.0.0',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: dbHealth,
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/problems', problemRoutes);
  app.use('/api/sessions', sessionRoutes);
  app.use('/api/tutor', tutorRoutes);
  app.use('/api/execution', executionRoutes);
  app.use('/api/submissions', submissionRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/revisions', revisionRoutes);
  app.use('/api/experiments', experimentRoutes);
  app.use('/api/admin', adminExperimentRoutes);
  app.use('/api/goals', goalRoutes);
  app.use('/api/recommendations', recommendationRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
