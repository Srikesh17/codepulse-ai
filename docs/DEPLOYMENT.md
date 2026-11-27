# CodePulse AI — Production Deployment Guide

CodePulse AI is architected for zero-cost, high-reliability deployment on **Vercel** (Frontend) and **Render** (Backend), with **Supabase PostgreSQL** (Database).

---

## 1. Architecture Overview

- **Frontend:** React + Vite SPA deployed on Vercel with automatic asset hashing, gzip/brotli compression, and route rewrites.
- **Backend:** Node.js Express server on Render with auto-deploy, environment variables, and health probes.
- **Database:** Supabase-hosted PostgreSQL instance with connection pooling.
- **Execution Provider:** Judge0 API with sandboxed local Python execution fallback.

---

## 2. Vercel Configuration (Frontend)

- **Root Directory:** `client`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Configuration File:** `client/vercel.json`
- **Environment Variables:**
  - `VITE_API_BASE_URL`: `https://codepulse-ai-server.onrender.com`

---

## 3. Render Configuration (Backend)

- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Configuration File:** `render.yaml`
- **Health Check Path:** `/api/health/live`
- **Required Environment Variables:**
  - `NODE_ENV`: `production`
  - `PORT`: `10000`
  - `DATABASE_URL`: `postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres`
  - `JWT_SECRET`: High-entropy string (min 32 characters)
  - `CLIENT_ORIGIN`: `https://codepulse-ai.vercel.app`
  - `COOKIE_SAMESITE`: `none`
  - `COOKIE_SECURE`: `true`
  - `GEMINI_API_KEY`: Google AI Studio Gemini API key
  - `GEMINI_MODEL`: `gemini-2.5-flash`
  - `EXECUTION_PROVIDER`: `judge0`
  - `JUDGE0_API_KEY`: RapidAPI Judge0 key (optional; falls back to sandboxed local execution)
  - `EXPERIMENTS_ENABLED`: `true`

---

## 4. Supabase Database Setup

1. Create a PostgreSQL project on Supabase.
2. In Project Settings -> Database, copy the connection URI.
3. Run migrations sequentially from `database/migrations/`:
   ```bash
   npm run migrate
   ```
4. Verify all tables (`users`, `problems`, `test_cases`, `practice_sessions`, `code_drafts`, `submissions`, `learning_events`, `active_practice_heartbeats`, `revision_schedules`, `revision_attempts`, `experiments`, `experiment_assignments`, `daily_goals`) are initialized.

---

## 5. Post-Deployment Smoke Test Procedure

1. Visit the deployed frontend URL (`https://codepulse-ai.vercel.app`).
2. Test user registration and login.
3. Open problem catalog and load `Two Sum`.
4. Trigger Level 1 Socratic hint.
5. Run test cases and submit solution.
6. Verify Accepted progress and revision schedule creation at `/revision`.
7. Verify telemetry charts at `/analytics`.
