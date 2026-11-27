# CodePulse AI — Socratic Coding & Retention Coach

> **"Learn to Solve, Not Just to Submit."**
> Build independent coding skills with progressive AI guidance, hands-on practice, and personalized spaced revision.

CodePulse AI is a data-driven full-stack educational platform designed to eliminate passive solution memorization during technical interview preparation. Instead of dumping direct code solutions, CodePulse AI employs a structured Socratic methodology: asking diagnostic questions, probing algorithmic invariants, and guiding candidates to discover optimal solutions on their own for deep, durable recall.

---

## 🚀 Live Demo & Deployment Target

- **Frontend Platform:** [Vercel](https://vercel.com) (Deployed at `https://codepulse-ai.vercel.app`)
- **Backend Platform:** [Render](https://render.com) (Web Service at `https://codepulse-ai-server.onrender.com`)
- **Database:** [Supabase PostgreSQL](https://supabase.com) (Pooled connection mode with SSL)
- **Status:** **Phase 7 of 7 Complete — Production Release**

---

## 🌟 Core System Capabilities

### 1. Socratic AI Tutor & Educational Guardrails (Gemini API)
- **Progressive Hinting:** 3-tier guidance system (Level 1: Guided Thinking, Level 2: Concept Direction, Level 3: Implementation Guidance) unlocked sequentially.
- **Teaching Modes:** Socratic Guided (probing questions) and Direct Concept (data structure trade-offs).
- **Zero Solution Dumps:** Structured JSON responses validated with Zod; prompt guardrails isolate untrusted student code and filter out hidden unit tests.
- **Cost & Rate Controls:** 5 requests/min rate limit and 50 hints/day quota per student.

### 2. Isolated Code Execution Sandbox
- **Resource Limits:** Strict CPU (2s), wall-clock (5s), and memory (128MB) limits per run.
- **Automated Grading:** Solution evaluation against public and hidden unit test cases.
- **Reliable Local Fallback:** When third-party execution providers are unconfigured, `localPython.provider.js` executes Python code safely in isolated subprocesses.

### 3. Spaced Revision & Retention Engine
- **Interval Repetition:** Automatically schedules practice sessions at Day 1, 3, 7, 14, and 30 intervals upon problem solve.
- **Outcome Classification:** Classifies revision attempts into `independent`, `assisted`, `unsuccessful`, and `abandoned`.
- **Revision Center (`/revision`):** Real-time queue for due cards, upcoming milestones, and retention statistics.

### 4. Learning Analytics & Habit Telemetry
- **Active Practice Duration:** Foreground heartbeats record focused coding time (120s inactivity cutoff).
- **Independent Solve Rate:** Quantifies the percentage of problems solved without AI assistance.
- **Topic Mastery Heatmap:** Transparent multi-factor mastery scoring across all DSA categories.
- **Weekly Report & Export:** 7-day retrospective and sanitized CSV/JSON exports with spreadsheet formula injection protection.

### 5. Controlled A/B Experimentation
- **Empirical Study:** Persistent 50/50 server-side randomized assignment comparing Socratic Guided vs. Direct-Concept learning.
- **Ethical Safeguards:** Explicit voluntary consent flow and withdrawal capabilities.
- **Statistical Rigor:** 95% Wilson score confidence intervals and $N \ge 30$ sample size guardrails.

### 6. LeetCode-Style Modern Coding Workspace
- **2-Panel Layout:** Left panel for problem statement and submissions; right panel for Monaco Editor and test console.
- **Sidebar Collapse:** Quick toggle adjacent to the CodePulse AI logo for expanded screen real estate.
- **Multi-Language Selector:** Python 3 (active execution) + C, C++, Java, JavaScript options.
- **Collapsible Socratic Drawer:** Floating Gemini coach drawer accessible directly above the editor.
- **Execution Console:** Testcase tabs (Case 1, 2, 3 + Custom) with Run (bottom left) and Submit (bottom right).

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend Client (React 18 + Vite)"]
        UI["SPA Routes (Lazy Loaded with Suspense)"]
        Monaco["Monaco Code Editor"]
        Console["LeetCode Console (Run / Submit)"]
    end

    subgraph Backend["API Server (Express on Render)"]
        ReqLog["Request Logger & X-Request-Id"]
        Security["Helmet CSP, CORS, Rate Limiters"]
        Auth["JWT & HttpOnly Cookie Middleware"]
        Services["Domain Services (Tutor, Execution, Analytics, Revision)"]
    end

    subgraph External["External Services"]
        Gemini["Google Gemini 2.5 Flash API"]
        Sandbox["Judge0 Sandbox / Local Python Engine"]
        Postgres[("Supabase PostgreSQL Database")]
    end

    Client --> Backend
    Backend --> Postgres
    Backend --> Gemini
    Backend --> Sandbox
```

---

## 📂 Repository Structure

```
CodePulse AI/
├── .github/workflows/ci.yml       # GitHub Actions CI workflow
├── client/                        # React 18 + Vite SPA Frontend
│   ├── public/                    # Favicon, robots.txt, sitemap.xml
│   ├── src/
│   │   ├── components/            # Reusable UI, analytics, workspace components
│   │   ├── hooks/                 # Autosave, telemetry, and heartbeat hooks
│   │   ├── pages/                 # Route components (lazy-loaded)
│   │   └── services/              # API clients and HTTP transport
│   ├── package.json
│   └── vercel.json                # Vercel SPA routing and security headers
├── server/                        # Node.js + Express Backend
│   ├── src/
│   │   ├── controllers/           # HTTP handlers
│   │   ├── middleware/            # Auth, admin, logging, validation, error handling
│   │   ├── repositories/          # Database query abstractions
│   │   ├── routes/                # Express API routes
│   │   ├── services/              # Business logic & external adapters
│   │   └── utils/                 # Statistical analysis & schedulers
│   ├── tests/                     # 106 automated tests across 6 suites
│   ├── package.json
│   └── .env.example
├── database/                      # SQL migrations (001 through 011)
├── docs/                          # Architecture, security, API, and interview docs
└── render.yaml                    # Render production backend deployment config
```

---

## 🛠️ Local Setup & Development

### Prerequisites
- Node.js (v20 or higher)
- PostgreSQL (or free Supabase project)
- Python 3.10+ (for local code execution)

### 1. Clone the repository
```bash
git clone https://github.com/your-username/codepulse-ai.git
cd codepulse-ai
```

### 2. Configure Backend Environment
```bash
cd server
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT_SECRET, and optional GEMINI_API_KEY
npm install
npm run migrate
```

### 3. Configure Frontend Environment
```bash
cd ../client
cp .env.example .env
npm install
```

### 4. Run Development Servers
```bash
# Terminal 1: Backend API (Port 3001)
cd server
npm run dev

# Terminal 2: Frontend SPA (Port 3000)
cd client
npm run dev
```

---

## 🧪 Testing & Verification

The test suite validates authentication, data isolation, progressive hinting, sandboxed execution, analytics, and security:

```bash
# Run all 106 backend tests
cd server
npm test

# Build frontend production bundle
cd ../client
npm run build
```

**Test Suite Summary: 6/6 test files passed, 106/106 tests passed.**

---

## 🔒 Security & Data Protection

- **No Passwords in Plaintext:** Salt-hashed with `bcryptjs` (12 rounds).
- **HttpOnly Cookies:** JWTs protected against client-side script inspection.
- **IDOR Defense:** All private resources enforce server-side user ownership verification.
- **Subprocess Isolation:** Untrusted code executed in bounded sandboxes; never in Express.
- **CSV Formula Sanitization:** Spreadsheet formulas (`=`, `+`, `-`, `@`) escaped on export.
- **Zero Ordinary Comments:** Codebase strictly adheres to zero-comment production policy.

---

## 📚 Technical Documentation

- [System Architecture](docs/ARCHITECTURE.md)
- [Database Schema & ERD](docs/DATABASE.md)
- [API Reference](docs/API.md)
- [AI Tutor & Guardrails](docs/AI_TUTOR.md)
- [Security Audit & Isolation](docs/SECURITY.md)
- [Testing & Quality Assurance](docs/TESTING.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Technical Interview Guide & 40+ Q&As](docs/INTERVIEW_GUIDE.md)
- [Final Release Checklist](docs/RELEASE_CHECKLIST.md)

---

## 📄 License

MIT License. Designed and engineered for professional educational demonstration.
