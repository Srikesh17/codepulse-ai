# CodePulse AI — Socratic Coding & Retention Coach

> **"Stop Copying Solutions. Start Thinking Like an Engineer."**

CodePulse AI is a modern full-stack web platform designed to eliminate passive pattern memorization during technical interview preparation. Instead of dumping direct code solutions, CodePulse AI employs a structured Socratic methodology: asking diagnostic questions, probing algorithmic invariants, and guiding candidates to discover optimal solutions on their own for deep, durable recall.

---

## 🚀 Live Demo & Deployment Target

- **Frontend:** [Vercel](https://vercel.com)
- **Backend:** [Render](https://render.com)
- **Database:** [Supabase PostgreSQL](https://supabase.com)
- **Current Milestone:** **Phase 6 of 7** — Learning Analytics, Event Telemetry, Spaced Revision, Retention Measurement, and Controlled A/B Experimentation.

---

## ✨ Features Implemented

### Phase 6: Learning Analytics, Spaced Revision & Controlled A/B Testing
- **Centralized Event Telemetry & Learning Analytics:**
  - Event telemetry table (`learning_events`) with idempotent keys and audit metadata.
  - Active practice duration estimated via bounded 30-second editor heartbeats (`active_practice_heartbeats`).
  - Core metrics: Unique Problems Solved, Submission Accuracy Rate, Independent Solve Rate (zero hints prior to acceptance), Hint Dependency, Practice Duration, Topic Performance, Streaks.
  - Comprehensive Recharts analytics dashboard (`/analytics`) with daily practice trends, hint distribution, date filtering (`7d`, `30d`, `90d`, `all`).
- **Spaced Revision Engine & Retention Center:**
  - Multi-stage spaced repetition schedule (`revision_schedules`: Day 1, 3, 7, 14, 30).
  - Automatic schedule creation on first verified `Accepted` problem solve.
  - Independent vs assisted vs unsuccessful vs abandoned outcome tracking (`revision_attempts`).
  - Dedicated Revision Center (`/revision`) with due, upcoming, and historical review tracking.
- **Controlled A/B Experimentation:**
  - Server-side persistent 50/50 random assignment comparing Socratic diagnostic questioning vs Direct-Concept instruction.
  - Explicit voluntary consent flow and withdrawal support.
  - Primary metric: Day 7 Independent Revision Success Rate.
  - Statistical analysis engine with 95% Wilson confidence intervals, two-proportion comparisons, and data-sufficiency guardrails ($N \ge 30$).
  - Admin Experiment Dashboard (`/admin/experiments`).
- **Five Minor Enhancements:**
  - **Daily Learning Goals:** Configurable problem, time, and revision targets with real-time completion tracking.
  - **Topic Mastery Heatmap:** Transparent multi-factor performance scoring (40% independent solve, 30% completion, 30% accuracy).
  - **Personalized Recommendations:** Rule-based recommendation engine prioritizing due reviews, recent failure topics, and next progression.
  - **Weekly Learning Report:** 7-day retrospective comparing with prior week.
  - **Analytics Export:** Student-level learning summary exports in JSON and sanitized CSV (with spreadsheet formula injection protection).
- **Workspace UI Upgrades (LeetCode Environment):**
  - Collapsible sidebar toggle (`PanelLeftClose` / `PanelLeftOpen`) next to logo for expanded coding area.
  - 2-panel LeetCode workspace layout (Left: Description/Submissions, Right: Editor + Testcases/Results console).
  - Multi-language dropdown toolbar (Python 3, C, C++, Java, JavaScript).
  - Collapsible Gemini Socratic Coach drawer on top of code editor.
  - Bottom console with `Testcase` (Case 1, 2, 3 + Custom) and `Test Result` tabs.
  - Run button on bottom left, Submit button on bottom right.
  - Local Python execution provider fallback ensuring reliable offline execution.

### Phase 5: Sandboxed Code Execution & Automated Evaluation
- **Judge0-Compatible Sandboxed Execution:**
  - Python 3 code execution isolated outside Express runtime (`server/src/services/providers/judge0.provider.js`).
  - Strict CPU (5.0s) and memory (128 MB) limits with time/memory profiling.
  - Python test harness with base64 arg serialization, `TreeNode` parsing, and structured boundary markers.
- **Automated Submission Evaluation:**
  - Database schema (`database/migrations/010_code_execution_and_submissions.sql`) for test cases, execution jobs, submissions, and progress.
  - 104 seeded test cases across 13 problems (minimum 3 public and 5 hidden per problem).
  - Multiple output comparators: `exact`, `pair_sum`, `three_sum`, `unordered_array`, `float_tolerance`, `tree`.
- **Information Leakage Prevention:**
  - Hidden test inputs, expected outputs, and actual values are strictly withheld from client responses and tutor prompts.
- **AI-Assisted Debugging:**
  - Practice workspace "Ask AI Tutor to Explain this Error" button links execution results to the Socratic Gemini tutor.
  - Socratic tutor receives execution verdict and failing public test context without leaking complete answers.
- **Verified Student Progress & Completion Tracking:**
  - `student_problem_progress` tracks `attempted` and `solved` status.
  - `problems_solved` increments strictly upon first verified `Accepted` submission.
  - Catalog UI reflects verified problem completion with checkmarks and status filters (All / Solved / Attempted / Not Attempted).
- **Execution & Workspace UI:**
  - Tabbed `ExecutionPanel` (Results, Submissions History, Custom Test Runner).
  - Verdict badge with standard competitive programming color coding and status icons.
  - Keyboard shortcuts: `Ctrl+Enter` (Run Public Tests), `Ctrl+Shift+Enter` (Submit Solution), `Ctrl+S` (Save Draft).
- **Automated Verification:**
  - 63 Vitest tests passing across Auth, Problems, Sessions, AI Tutor, and Code Execution.
  - 21-case code execution evaluation dataset in `evaluation/code_execution_cases.json`.

### Phase 4: Gemini AI Tutor, Progressive Hinting & AI Guardrails
- **Official Google Gen AI SDK Integration (`@google/genai`):**
  - Backend AI service (`server/src/services/gemini.service.js` & `server/src/config/gemini.js`).
  - Model configured via `GEMINI_MODEL` (defaults to `gemini-2.5-flash`).
  - Strict server-side API key containment — never exposed to client bundles or browser storage.
  - Request timeouts (30s), limited retry for transient network errors, token usage telemetry.
- **Three Progressive Hint Levels:**
  - **Level 1 (Guided Thinking):** Diagnostic questions, pattern invariant prompts, identifying redundant work without revealing data structures.
  - **Level 2 (Concept Direction):** Algorithmic paradigms (hash maps, sliding window, prefix sums) and space-time trade-off explanations.
  - **Level 3 (Implementation Guidance):** Loop structure, pointer boundary updates, base cases, and edge case conditions without full executable solutions.
  - Backend-enforced progression tracked in `tutor_session_state`.
- **Two Teaching Modes:**
  - **Socratic Mode:** Questions probing mental models and invariant discovery.
  - **Direct-Concept Mode:** Clear, direct explanations of principles while respecting the current unlocked hint level.
- **Layered Educational Guardrails (`server/src/services/guardrail.service.js`):**
  - **Layer 1 (Input Validation):** Zod request validation, message/code bounds, prompt injection heuristic screening.
  - **Layer 2 (Prompt Boundaries):** Trusted instructions separated from untrusted student input and code via clear delimiters.
  - **Layer 3 (Output Validation):** Regex and heuristic detection preventing full function leakage, prompt disclosure, fabricated execution claims, and script/HTML injection.
  - **Curated Fallbacks:** Automatic substitution of safe curated guidance if Gemini output violates guardrails or if API keys are unconfigured.
- **Database Persistence & Session Scoping:**
  - `tutor_interactions` (`database/migrations/009_tutor_interactions.sql`) records prompt version, model, guardrail status, tokens, latency.
  - `tutor_session_state` stores unlocked level and total hint counts.
  - `GET /api/tutor/sessions/:sessionId/history` restores previous hint dialogue across page refreshes.
  - Idempotency with `requestId` to prevent double-charging or duplicate statistics.
  - Atomic transaction increments `student_statistics.hints_used` and logs `user_activity`.
- **Rate Limiting & Cost Controls:**
  - 5 requests/minute per authenticated user via Express rate-limiting.
  - 50 requests/day per authenticated user queried from PostgreSQL.
- **Clean Production UI:**
  - Modular `TutorPanel`, `HintLevelIndicator`, `TeachingModeSelector`, `TutorMessage`, `TutorInput`, and `TutorLoading`.
  - Zero development-phase announcements or future promises in customer-facing UI.
  - All ordinary comments removed from project-owned source code.
  - 39 Vitest tests passing across authentication, catalog, sessions, and AI guardrails.
  - 22-case AI evaluation benchmark in `evaluation/tutor_cases.json`.

### Phase 3: Coding Problem Catalog, Monaco Editor, and Practice Sessions
- **PostgreSQL Problem Catalog (`problems` table):**
  - Database schema (`database/migrations/005_problems.sql`) with difficulty checks, GIN indexing on topics array, and unique slug keys.
  - 13 original coding problems across core algorithmic patterns seeded via `database/seed_problems.js`.
  - Backend API: `GET /api/problems` (with search, difficulty, and topic filters) and `GET /api/problems/:slug`.
- **Practice Sessions & Code Persistence:**
  - `practice_sessions` table (`database/migrations/006_practice_sessions.sql`) tracking active, paused, and completed sessions.
  - `code_drafts` table (`database/migrations/007_code_drafts.sql`) with monotonic versioning for concurrency control.
  - `practice_attempts` table (`database/migrations/008_practice_attempts.sql`) storing manual snapshots as `not_evaluated`.
- **Autosave Engine & Custom Hook (`useCodeDraft`):**
  - 1.5-second debounced autosave on keystrokes.
  - Keyboard shortcut `Ctrl+S` / `Cmd+S` immediate flush.
  - Stale write detection: returns HTTP 409 Conflict when client version falls behind stored version.
  - Reset to starter code with confirmation dialog.
- **Frontend Integration:**
  - Modernized `ProblemsPage.jsx` and `PracticePage.jsx` connected to real backend APIs with graceful fallback.
  - Clear user messaging: Code execution clearly scheduled for Phase 5 sandbox; AI hints scheduled for Phase 4.
  - Resolved Phase 2 bugs: prevented demo user overwrite of real authenticated sessions, and handled 401 unauthenticated transitions smoothly.
- **Automated Verification:**
  - Comprehensive 25-test suite across Phase 2 and Phase 3 passing in Vitest.
  - Clean Vite production build with zero errors.

### Phase 2: Real Authentication & Student Profiles
- **Registration & Login:** Express REST APIs backed by Supabase PostgreSQL, bcryptjs (12 salt rounds), and JWT in HttpOnly cookies.
- **Session Hydration:** Persistent sessions via `GET /api/auth/me`.
- **Student Dashboard:** Real metrics, activity logging, and profile management.
- Automated test suite with 13 Vitest/Supertest tests passing.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend Framework** | React.js 18 (Vite) |
| **Styling & Design System** | Tailwind CSS (Charcoal/Navy surfaces + Emerald accents) |
| **Routing & Auth Guards** | React Router DOM v6 + ProtectedRoute |
| **Backend Runtime** | Node.js + Express.js |
| **Database** | PostgreSQL (Supabase) with `pg` connection pool |
| **Authentication & Crypto** | JWT (HttpOnly Cookies), bcryptjs (12 salt rounds) |
| **Validation** | Zod |
| **Testing** | Vitest + Supertest |

---

## 📂 Project Structure

```text
codepulse-ai/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   │   └── ProtectedRoute.jsx
│   │   │   ├── layout/
│   │   │   │   ├── AppLayout.jsx
│   │   │   │   ├── PublicNavbar.jsx
│   │   │   │   └── Footer.jsx
│   │   │   └── ui/
│   │   │       ├── Badge.jsx
│   │   │       ├── Button.jsx
│   │   │       ├── Card.jsx
│   │   │       ├── DemoNoticeBanner.jsx
│   │   │       └── Input.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ToastContext.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── authApi.js
│   │   │   ├── userApi.js
│   │   │   └── dashboardApi.js
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   ├── SignupPage.jsx
│   │   │   └── ...
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── env.js
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── user.controller.js
│   │   │   └── dashboard.controller.js
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js
│   │   │   ├── error.middleware.js
│   │   │   └── validate.middleware.js
│   │   ├── repositories/
│   │   │   ├── user.repository.js
│   │   │   ├── activity.repository.js
│   │   │   └── statistics.repository.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── user.routes.js
│   │   │   └── dashboard.routes.js
│   │   ├── services/
│   │   │   ├── auth.service.js
│   │   │   ├── user.service.js
│   │   │   └── dashboard.service.js
│   │   ├── validators/
│   │   │   ├── auth.validator.js
│   │   │   └── profile.validator.js
│   │   ├── app.js
│   │   └── index.js
│   ├── tests/
│   │   └── api.test.js
│   ├── .env.example
│   ├── package.json
│   └── vitest.config.js
├── database/
│   ├── migrations/
│   │   ├── 001_users.sql
│   │   ├── 002_user_profiles.sql
│   │   ├── 003_user_activity.sql
│   │   └── 004_student_statistics.sql
│   └── migrate.js
├── docs/
│   ├── ARCHITECTURE.md
│   ├── PRD.md
│   └── ROADMAP.md
└── README.md
```

---

## ⚡ Local Setup Instructions

### 1. Prerequisites
- Node.js >= 18.0.0
- PostgreSQL database instance (or Supabase project)

### 2. Backend Setup
```bash
cd server
npm install
cp .env.example .env
# Edit server/.env with your DATABASE_URL and JWT_SECRET

# Run database migrations
npm run migrate

# Start development backend
npm run dev
# Server will run on http://localhost:3001
```

### 3. Frontend Setup
```bash
cd client
npm install
cp .env.example .env
# Ensure VITE_API_BASE_URL=http://localhost:3001

# Start development client
npm run dev
# Client will open on http://localhost:3000
```

### 4. Running Backend Automated Tests
```bash
cd server
npm test
```

---

## 🌐 Deployment Instructions

### Backend: Render
1. Create a **Web Service** on Render connected to your repository.
2. Root Directory: `server`
3. Build Command: `npm install`
4. Start Command: `node src/index.js`
5. Configure Environment Variables:
   - `DATABASE_URL`: Your Supabase connection string.
   - `JWT_SECRET`: A secure 32+ character random secret.
   - `CLIENT_ORIGIN`: Your deployed frontend URL (e.g., `https://codepulse-ai.vercel.app`).
   - `NODE_ENV`: `production`
   - `COOKIE_SAMESITE`: `none` (Required for cross-site cookie transmission between Render & Vercel).
   - `COOKIE_SECURE`: `true` (HTTPS is required when SameSite is None).

### Frontend: Vercel
1. Import repository on Vercel.
2. Root Directory: `client`
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. Configure Environment Variables:
   - `VITE_API_BASE_URL`: Your Render backend URL (e.g., `https://codepulse-api.onrender.com`).

---

## 🗺️ Seven-Phase Roadmap

- [x] **Phase 1: Deployable Frontend & Monaco Workspace**
- [x] **Phase 2: Backend Foundation, Authentication & PostgreSQL** (Current)
- [ ] **Phase 3: Problem Catalog, Monaco Editor Integration & Practice Session Tracking**
- [ ] **Phase 4: Sandboxed Code Execution Engine**
- [ ] **Phase 5: Spaced-Repetition Retention Tracking**
- [ ] **Phase 6: End-to-End Testing & Hardening**
- [ ] **Phase 7: Production Release & CI/CD**
