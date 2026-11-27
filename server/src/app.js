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
import { requestLogger } from './middleware/logger.middleware.js';

export function createApp() {
  const app = express();

  app.use(requestLogger);

  app.use(
    helmet({
      contentSecurityPolicy: env.NODE_ENV === 'production' ? {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'https://cdn.jsdelivr.net'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'", 'https:', 'wss:', 'http://localhost:*'],
          workerSrc: ["'self'", 'blob:'],
        },
      } : false,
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
      exposedHeaders: ['Set-Cookie', 'X-Request-Id'],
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

  app.get('/api/health/live', (req, res) => {
    res.status(200).json({
      status: 'live',
      service: 'codepulse-ai-server',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/health/ready', async (req, res) => {
    const dbHealth = await checkDatabaseHealth();
    const isReady = dbHealth.status === 'connected' || dbHealth.status === 'unconfigured';

    res.status(isReady ? 200 : 503).json({
      status: isReady ? 'ready' : 'not_ready',
      database: dbHealth,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/health/features', (req, res) => {
    res.status(200).json({
      aiTutor: Boolean(env.GEMINI_API_KEY),
      codeExecution: true,
      spacedRevision: true,
      experimentation: Boolean(env.EXPERIMENTS_ENABLED),
      localSandbox: true,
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
