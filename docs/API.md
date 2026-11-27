# CodePulse AI — API Reference Documentation

All endpoints are hosted at `/api`. Private endpoints require authentication via HttpOnly `token` cookie or `Authorization: Bearer <token>` header.

---

## 1. System Health & Infrastructure

### `GET /api/health`
General system and database health check.
- **Response `200`:**
  ```json
  {
    "status": "healthy",
    "service": "codepulse-ai-server",
    "version": "1.0.0",
    "environment": "production",
    "uptimeSeconds": 3600,
    "database": { "status": "connected", "latencyMs": 14 }
  }
  ```

### `GET /api/health/live`
Kubernetes/Render liveness probe.
- **Response `200`:** `{ "status": "live", "uptimeSeconds": 3600 }`

### `GET /api/health/ready`
Readiness probe verifying database connectivity.
- **Response `200` / `503`:** `{ "status": "ready", "database": { ... } }`

### `GET /api/health/features`
Verified active capabilities and sandbox availability.
- **Response `200`:**
  ```json
  {
    "aiTutor": true,
    "codeExecution": true,
    "spacedRevision": true,
    "experimentation": true,
    "localSandbox": true
  }
  ```

---

## 2. Authentication (`/api/auth`)

- `POST /api/auth/register`: `{ fullName, email, password, confirmPassword }` -> 201
- `POST /api/auth/login`: `{ email, password }` -> 200 (sets HttpOnly cookie)
- `POST /api/auth/logout`: -> 200 (clears cookie)
- `GET /api/users/me`: Current user profile and statistics.
- `PATCH /api/users/me`: `{ name, bio, preferred_language }`

---

## 3. Problem Catalog (`/api/problems`)

- `GET /api/problems?search=&difficulty=&topic=&page=&limit=`: Paginated problem catalog.
- `GET /api/problems/:slug`: Complete problem statement with public test examples and starter code.
- `GET /api/problems/progress/all`: Solved status breakdown for authenticated user.

---

## 4. Practice Sessions & Drafts (`/api/sessions`)

- `POST /api/sessions`: `{ problemId }` -> Starts new or resumes active practice session.
- `GET /api/sessions/:id`: Retrieves practice session metadata.
- `PUT /api/sessions/:id/draft`: `{ code, version, language }` -> Optimistic concurrency code draft save.
- `POST /api/sessions/:id/attempts`: `{ code, attemptType }` -> Records snapshot attempt.

---

## 5. AI Tutor & Socratic Guidance (`/api/tutor`)

- `POST /api/tutor/hint`: `{ sessionId, level, mode, message }` -> Progressive structured hint.
  - Rate limited to 5 requests/minute.
  - Enforces progressive level unlock (Level 1 -> Level 2 -> Level 3).
- `GET /api/tutor/sessions/:sessionId/history`: Full conversation history for practice session.

---

## 6. Code Execution & Submissions (`/api/execution` & `/api/submissions`)

- `POST /api/execution/run`: `{ sessionId, code, customTestCases }` -> Run public/custom tests.
- `POST /api/execution/submit`: `{ sessionId, code }` -> Evaluate against hidden and public test suites.
- `GET /api/submissions/problem/:problemId`: Submissions history for current student on problem.
- `GET /api/submissions/:id`: Detailed execution result with stdout, execution time, and memory.

---

## 7. Spaced Revision (`/api/revisions`)

- `GET /api/revisions/due`: List of revision problems currently due for review.
- `GET /api/revisions/upcoming`: Scheduled future revision reviews.
- `GET /api/revisions/history`: Paginated completed revision attempts.
- `GET /api/revisions/summary`: Aggregated retention rates and cycle status.
- `POST /api/revisions/:scheduleId/start`: Launch practice session linked to revision schedule.
- `POST /api/revisions/attempts/:attemptId/finish`: `{ outcome }` -> Finalize revision attempt (`independent`, `assisted`, `unsuccessful`, `abandoned`).

---

## 8. Learning Analytics & Goals (`/api/analytics` & `/api/goals`)

- `POST /api/analytics/events`: Ingest structured learning telemetry.
- `POST /api/analytics/heartbeat`: `{ sessionId }` -> Record active coding duration.
- `GET /api/analytics/overview?range=30d`: Independent solve rate, hint dependence, active time.
- `GET /api/analytics/topics?range=30d`: Topic mastery breakdown across DSA topics.
- `GET /api/analytics/trends?days=30`: Temporal solve and active practice trends.
- `GET /api/analytics/weekly-report`: 7-day learning retrospective.
- `GET /api/analytics/export?format=csv&range=30d`: Formula-injection-sanitized export.
- `GET /api/goals`: Daily problem and practice minute targets and progress.
- `PUT /api/goals`: `{ targetProblems, targetMinutes, targetRevisions }` -> Update daily goals.
- `GET /api/recommendations`: Deterministic next-problem recommendations.

---

## 9. A/B Experimentation (`/api/experiments` & `/api/admin`)

- `GET /api/experiments/available`: Active educational studies with consent disclosures.
- `POST /api/experiments/:id/enroll`: `{ consentAccepted: true }` -> 50/50 randomized variant assignment.
- `GET /api/experiments/:id/assignment`: Current student's assigned variant.
- `POST /api/experiments/:id/withdraw`: Withdraw consent from active study.
- `GET /api/admin/experiments/:id/results`: Administrator statistical analysis and Wilson confidence intervals.
