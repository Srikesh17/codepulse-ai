# CodePulse AI — System Architecture Specification

This document details the complete end-to-end architecture of **CodePulse AI — Socratic Coding & Retention Coach**.

---

## 1. Overall System Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend Client (React 18 + Vite)"]
        Landing["Landing Page / Auth"]
        Workspace["Coding Workspace (Monaco Editor)"]
        TutorPanel["Gemini Socratic Coach Drawer"]
        ExecPanel["Testcases & Results Console"]
        AnalyticsDashboard["Learning Analytics & Heatmaps"]
        RevisionQueue["Spaced Revision Center"]
    end

    subgraph CDN["Edge & Delivery"]
        VercelEdge["Vercel Edge Network (SPA Routing, HTTPS)"]
    end

    subgraph Backend["API Server (Node.js + Express)"]
        ReqLogger["Request Logger & X-Request-Id"]
        Security["Security Middleware (Helmet, CORS, RateLimit)"]
        AuthMid["JWT & CSRF Auth Middleware"]
        Controllers["Domain Controllers"]
        Services["Business Services"]
        Repos["PostgreSQL Repositories"]
    end

    subgraph Sandboxes["Execution Engines"]
        Judge0["Judge0 Isolated Remote Sandbox"]
        LocalPy["Local Sandboxed Python Process Fallback"]
    end

    subgraph AI["AI Inference Engine"]
        Gemini["Google Gemini 2.5 Flash (Structured Output)"]
    end

    subgraph Persistence["Persistent Storage (Supabase)"]
        PostgreSQL[("PostgreSQL Database (Pooled)")]
    end

    Client --> CDN
    CDN --> Backend
    Backend --> Services
    Services --> Repos --> PostgreSQL
    Services --> Sandboxes
    Services --> AI
```

---

## 2. Authentication Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant Browser
    participant Express as Backend API
    participant DB as PostgreSQL

    Student->>Browser: Submit Login (Email + Password)
    Browser->>Express: POST /api/auth/login
    Express->>DB: Query user by email
    DB-->>Express: User record + password_hash
    Express->>Express: bcrypt.compare(password, password_hash)
    Express->>Express: Sign JWT (userId, role, exp: 7d)
    Express-->>Browser: 200 OK + Set-Cookie: token (HttpOnly, Secure, SameSite)
    Browser->>Express: GET /api/users/me (Cookie attached)
    Express-->>Browser: User profile & learning statistics
```

---

## 3. AI Tutor Request Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant Browser
    participant Express as Backend API
    participant DB as PostgreSQL
    participant Gemini as Google Gemini API

    Student->>Browser: Request Socratic Hint (Level 1)
    Browser->>Express: POST /api/tutor/hint (sessionId, level: 1, mode)
    Express->>Express: Rate limit check (5/min, 50/day)
    Express->>DB: Verify session ownership (IDOR check)
    Express->>DB: Fetch problem description, starter code & student draft
    Express->>Express: Filter out hidden test cases
    Express->>Express: Construct delimited, injection-resistant prompt
    Express->>Gemini: generateContent(systemPrompt, userPrompt, jsonSchema)
    Gemini-->>Express: Structured JSON (nudge, question, hint, nextStep)
    Express->>DB: Record interaction in tutor_interactions
    Express-->>Browser: 200 OK (Structured Socratic Guidance)
```

---

## 4. Code Execution Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant Browser
    participant Express as Backend API
    participant Sandbox as Execution Provider (Judge0 / Local)
    participant DB as PostgreSQL

    Student->>Browser: Click 'Submit'
    Browser->>Express: POST /api/execution/submit (sessionId, code)
    Express->>DB: Validate session ownership
    Express->>DB: Fetch public + hidden test cases
    Express->>Sandbox: Execute code against test suites (CPU: 2s, Mem: 128MB)
    Sandbox-->>Express: Results (verdict, stdout, runtime, memory)
    alt All Tests Passed
        Express->>DB: Insert into submissions (Verdict: 'Accepted')
        Express->>DB: Trigger revisionService.onProblemFirstSolved()
        Express->>DB: Create revision_schedules (Day 1 review)
    else Any Test Failed
        Express->>DB: Insert into submissions (Verdict: 'Wrong Answer' / 'TLE')
    end
    Express-->>Browser: 200 OK (Evaluation results without leaking hidden inputs)
```

---

## 5. Spaced Revision State Transitions

```mermaid
stateDiagram-v2
    [*] --> Scheduled_Stage_1: First Problem Solve (Accepted)
    Scheduled_Stage_1 --> Attempt_in_Progress: Due Date Reached (Day 1)
    
    Attempt_in_Progress --> Independent_Success: Solved with 0 Hints
    Attempt_in_Progress --> Assisted_Success: Solved with 1+ Hints
    Attempt_in_Progress --> Unsuccessful: Tests Failed / Incomplete
    Attempt_in_Progress --> Abandoned: Timed Out / Exited
    
    Independent_Success --> Scheduled_Stage_2: Advance to Day 3
    Assisted_Success --> Scheduled_Stage_2: Advance to Day 3
    Unsuccessful --> Scheduled_Stage_1: Reset to Day 1
    Abandoned --> Scheduled_Stage_1: Reset to Day 1
    
    Scheduled_Stage_2 --> Scheduled_Stage_3: Advance to Day 7
    Scheduled_Stage_3 --> Scheduled_Stage_4: Advance to Day 14
    Scheduled_Stage_4 --> Scheduled_Stage_5: Advance to Day 30
    Scheduled_Stage_5 --> Cycle_Completed: Mastered
    Cycle_Completed --> [*]
```

---

## 6. Controlled A/B Experiment Assignment & Measurement

```mermaid
flowchart LR
    A[Student Profile] --> B{Voluntary Study Consent?}
    B -- No --> C[Standard Platform Settings]
    B -- Yes --> D[Cryptographic 50/50 Hash]
    D --> E[Variant A: Socratic Guided]
    D --> F[Variant B: Direct Concept]
    E --> G[Record Day 7 Retention Outcome]
    F --> G
    G --> H{Sample Size N >= 30?}
    H -- No --> I[Preliminary Indication]
    H -- Yes --> J[Wilson 95% Confidence Interval & Hypothesis Test]
```

---

## 7. Database Entity Relationships

Refer to [docs/DATABASE.md](file:///c:/Users/srike/OneDrive/Desktop/CodePulse AI/docs/DATABASE.md) for the complete ERD and column definitions.
