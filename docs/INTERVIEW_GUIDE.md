# CodePulse AI — Technical Interview Guide & Architecture Defense

This guide prepares engineers to speak in-depth about the architecture, security, distributed system trade-offs, and product design of CodePulse AI during technical interviews.

---

## 1. 30-Second Elevator Pitch

> "CodePulse AI is an AI-powered coding and spaced-retention coach built with React, Node.js, and PostgreSQL. Unlike traditional platforms that encourage copying full solutions when stuck, CodePulse AI uses a multi-tier Socratic guidance engine powered by Google Gemini to nudge student mental models with progressive conceptual hints without giving away complete code. It combines isolated sandboxed code execution, active practice heartbeats, and a clinical spaced-repetition scheduler (Days 1, 3, 7, 14, 30) to scientifically measure and improve independent problem-solving ability over time."

---

## 2. 2-Minute Project Explanation

> "The core problem CodePulse AI addresses is the 'grind and forget' cycle of competitive programming. Students frequently grind LeetCode problems by reading solutions within 10 minutes, giving them an illusion of competence that vanishes during real technical interviews.
>
> We engineered CodePulse AI around three interconnected pillars:
> 1. **Socratic AI Tutoring:** We developed structured prompt guardrails that enforce three progressive hint levels: Level 1 provides conceptual nudges, Level 2 points out algorithmic strategies, and Level 3 offers pseudocode guidance. Output is validated against strict Zod schemas, untrusted student code is isolated, and hidden unit tests are filtered server-side to prevent solution leaks.
> 2. **Isolated Sandboxed Execution:** Untrusted student Python solutions run in an isolated execution environment bounded by strict CPU (2s), wall-clock (5s), and memory (128MB) constraints, grading both public and hidden test cases while tracking verified completion.
> 3. **Spaced Revision & Controlled Experimentation:** When a student solves a problem, our spaced repetition engine schedules re-practice at 1, 3, 7, 14, and 30-day intervals, tracking whether retention attempts are solved independently or with assisted hints. Furthermore, we built an integrated A/B experimentation platform with user-level voluntary consent and Wilson score confidence intervals to empirically test whether Socratic inquiry yields superior 7-day retention compared to direct concept explanations."

---

## 3. Deep Technical Walkthrough

### System Architecture
The application uses a decoupled client-server architecture:
- **Client:** React 18, Vite, Tailwind CSS, Monaco Editor, and Recharts. Built with route-level lazy loading (`React.lazy` and `Suspense`), reducing the initial JavaScript bundle by 66% (63 kB core bundle) so non-coding pages load instantly.
- **Server:** Node.js and Express with a layered architecture: Routes -> Controllers -> Validators (Zod) -> Services -> Repositories -> PostgreSQL.
- **Database:** Supabase PostgreSQL with foreign key cascades, unique constraints, and B-Tree/GIN indexes for query performance.
- **AI Integration:** Google Gemini API with Zod structured output schemas and bounded conversation windows.
- **Execution Provider:** Judge0 API with an automated sandboxed local Python process fallback.

---

## 4. 40 Technical Interview Questions & Answers

### Architecture & Backend Design
1. **Why Node.js and Express over a monolithic framework like Next.js or Django?**
   Express gives fine-grained control over middleware ordering, raw HTTP stream handling for code execution, custom cookie flags across subdomains, and deterministic execution without serverless cold starts.
2. **Why PostgreSQL instead of MongoDB or DynamoDB?**
   The domain consists of deeply relational entities: users, problems, practice sessions, code drafts, submissions, revision schedules, and attempts. Relational integrity, foreign key cascades, and ACID transactions are critical to prevent orphaned sessions or corrupted progress metrics.
3. **How does connection pooling work with PostgreSQL in this app?**
   We configure `pg.Pool` with connection timeouts and idle timeouts, reusing database connections across HTTP request threads to prevent exhausting database connection limits during traffic spikes.
4. **How do you prevent N+1 query problems in analytics and catalogs?**
   We use aggregate queries (`COUNT(DISTINCT ...)`, `ARRAY_AGG`, and PostgreSQL `JOIN` operations) to compute metrics, solved states, and problem metadata in a single query rather than iterating over records in application memory.
5. **How are database migrations managed?**
   We use ordered SQL migration files (`001_...` through `011_...`) executed sequentially via an automated migration runner with transaction safety.

### Authentication & Security
6. **How does JWT authentication work in CodePulse AI?**
   Upon login, the server issues a signed JWT containing `userId` and `role`. It is transmitted in an `HttpOnly`, `SameSite=lax` (or `none` in cross-site prod), `Secure` cookie, preventing client-side JavaScript access and XSS theft.
7. **Why not store JWT tokens in localStorage?**
   Any script running on the page (including third-party analytics or npm dependencies) can read `localStorage`. HttpOnly cookies make tokens inaccessible to client scripts, neutralizing token-stealing XSS attacks.
8. **How do you prevent Cross-Site Request Forgery (CSRF)?**
   We enforce origin header validation, strict CORS allowlists, and SameSite cookie policies for all state-mutating requests.
9. **How is Insecure Direct Object Reference (IDOR) prevented?**
   Every private endpoint validates resource ownership server-side using the verified user ID from the JWT payload. Students cannot view or mutate another student's sessions, drafts, tutor history, or revision schedules.
10. **How are administrative endpoints protected?**
    Via `admin.middleware.js`, which checks `req.user.role === 'admin'` or domain authorization (`@codepulse.ai`). Unauthorized requests return `403 Forbidden`.
11. **How is SQL Injection prevented?**
    All database queries strictly use parameterized queries (`$1`, `$2`) provided by `pg`. Raw string concatenation is prohibited.
12. **How is CSV Formula Injection prevented?**
    When exporting learning analytics to CSV, any cell beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` is escaped with a leading single quote (`'`), preventing malicious formula execution when opened in Excel or Google Sheets.
13. **What security headers are configured?**
    Helmet is configured with `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`, and a custom Content Security Policy that allows Monaco web workers (`worker-src 'self' blob:`).
14. **How do you prevent brute-force attacks?**
    `express-rate-limit` limits login endpoints to 30 requests per 15 minutes per IP address.

### AI Tutor & Prompt Engineering
15. **How does the AI tutor receive problem and student context?**
    The backend assembles problem description, constraints, public examples, student code draft, active hint level, and recent conversation turns into a bounded prompt. Hidden unit tests are explicitly stripped before prompt creation.
16. **Why use structured JSON output for the AI tutor?**
    Unstructured text from LLMs can hallucinate code blocks or leak solutions. Structured output validated against Zod schemas ensures the response contains distinct fields: `conceptual_nudge`, `diagnostic_question`, `algorithmic_hint`, and `next_step`.
17. **What is Socratic teaching in this context?**
    Instead of delivering answers, the tutor responds with diagnostic probes: "What is the time complexity of your inner loop?" or "What lookup structure provides O(1) checks for previous values?"
18. **How does progressive hinting work?**
    Hint levels (Level 1, Level 2, Level 3) must be unlocked sequentially. The server rejects requests for Level 2 or Level 3 if the student has not yet reviewed the prerequisite levels.
19. **How do you mitigate prompt injection attacks?**
    Student code and user messages are isolated inside strict delimiter tags. The system prompt contains explicit guardrails ordering the model to treat input between delimiters as untrusted code rather than instructions.
20. **Why not use LangChain or LlamaIndex?**
    A direct SDK integration with `@google/genai` eliminates unnecessary dependency bloat, reduces cold start latency, simplifies debugging, and avoids leaky abstractions.
21. **How are AI rate limits and cost controls enforced?**
    We enforce rate limits of 5 requests per minute and daily quotas of 50 hints per student. Global timeouts (30s) prevent hung requests.
22. **What happens when the Gemini API is down or quota is exhausted?**
    The server catches provider errors gracefully and returns curated, deterministic guidance based on the problem topic, ensuring the student is never blocked.

### Code Execution & Sandboxing
23. **How is untrusted student Python code executed?**
    Code execution is delegated to an isolated sandbox provider (Judge0 API) or a sandboxed local Python process. It is never executed inside the Express process.
24. **What resource constraints are enforced on execution?**
    CPU limit: 2 seconds; Wall-clock limit: 5 seconds; Memory limit: 128 MB; Network access: disabled; Disk write: disabled.
25. **How are hidden test cases protected?**
    Hidden test cases are retrieved server-side and sent directly to the execution sandbox. Execution responses map verdicts (`Accepted`, `Wrong Answer`) without returning hidden inputs or outputs to the frontend.
26. **How does the local execution fallback work?**
    When external Judge0 credentials are unconfigured or remote execution fails, `localPython.provider.js` executes the code in a sandboxed child process via stdin with strict timeout controls.
27. **How is optimistic concurrency handled in code drafts?**
    Every draft update sends a version integer. If an incoming version is lower than the stored version (e.g. from a race condition or second browser tab), a 409 conflict is returned, preventing accidental overwrites.
28. **How is problem completion verified?**
    A problem is marked `Accepted` only when a submission passes 100% of public and hidden test cases in the sandbox. Manual attempt snapshots and test runs do not affect solved status.

### Learning Analytics & Spaced Revision
29. **How is the Independent Solve Rate calculated?**
    The percentage of first-time accepted problem solves completed with zero AI hints unlocked: $(\text{Zero-Hint First Solves} / \text{Total First Solves}) \times 100$.
30. **How is active practice duration measured?**
    The frontend dispatches heartbeats every 30 seconds if mouse or keyboard activity was detected in the last 120 seconds. The server caps each heartbeat at 30 active seconds, ignoring idle tabs.
31. **How does the Spaced Revision schedule work?**
    Upon the first accepted solve, a revision schedule is created at intervals of 1, 3, 7, 14, and 30 days based on the Ebbinghaus forgetting curve.
32. **What are the four revision attempt outcomes?**
    `independent` (solved with 0 hints), `assisted` (solved with 1+ hints), `unsuccessful` (failed tests), and `abandoned` (session left incomplete).
33. **What happens if a revision attempt fails?**
    The schedule resets to Interval 1 (Day 1) for re-consolidation, while preserving historical attempt records.
34. **How does the personalized problem recommendation engine work?**
    It prioritizes: 1) Overdue revision problems; 2) Topics with $<60\%$ mastery score; 3) Unattempted easy starter problems.

### A/B Experimentation & Statistics
35. **How does the A/B experimentation engine assign variants?**
    Upon voluntary student consent, a cryptographic hash of the user ID and experiment ID assigns a 50/50 variant (`socratic` vs `direct_concept`). The assignment is persisted in the database and immutable.
36. **What is the primary metric of the educational study?**
    The Day 7 independent revision success rate between the Socratic and Direct-Concept cohorts.
37. **Why use Wilson score confidence intervals instead of normal approximation?**
    Normal approximation produces inaccurate intervals for proportions near 0 or 1 and with small sample sizes. Wilson score intervals produce accurate, asymmetrical confidence bounds even with small $N$.
38. **What is the sample size guardrail?**
    Results are flagged as statistically preliminary until both variants accumulate at least $N \ge 30$ completed subjects.
39. **Can students withdraw from experiments?**
    Yes. Withdrawing sets `withdrawn_at` on their assignment record without deleting historical telemetry, adhering to ethical educational research standards.

### Frontend & Optimization
40. **How was the frontend bundle optimized?**
    We implemented route-level code splitting using `React.lazy` and `Suspense`. Heavy dependencies (Monaco Editor and Recharts) are isolated into on-demand chunks, reducing the core landing bundle from 186 kB down to 63 kB (15.6 kB gzip).

---

## 5. ATS-Friendly Resume Bullets

- **Engineered an AI-powered coding and retention platform** with React, Node.js, and Supabase PostgreSQL, featuring progressive 3-tier Socratic hinting and educational guardrails that reduced direct solution leakage.
- **Architected sandboxed code execution and automated grading pipelines** supporting Python test evaluation with CPU, memory, and wall-clock isolation limits, evaluating public and hidden test suites.
- **Developed a spaced-repetition retention engine (Days 1, 3, 7, 14, 30)** and active practice telemetry system tracking independent solve rates, topic mastery heatmaps, and habit trends.
- **Implemented an end-to-end controlled A/B experimentation framework** with voluntary consent, persistent 50/50 randomized variant assignment, and Wilson score confidence interval statistical analysis.
- **Hardened full-stack application security and performance**, implementing HttpOnly JWT authentication, IDOR mitigation, CSRF defense, CSP headers, and route-level lazy loading that decreased initial bundle size by 66%.

---

## 6. Engineering Trade-Offs

| Decision | Alternative Considered | Rationale & Trade-Off |
| :--- | :--- | :--- |
| **PostgreSQL Relational DB** | MongoDB / DynamoDB | Strict foreign keys and transactional consistency prevent orphaned sessions and skewed analytics; requires structured schema migrations. |
| **Direct LLM SDK Integration** | LangChain / LlamaIndex | Direct `@google/genai` calls minimize bundle overhead, cold starts, and debugging complexity; requires custom prompt construction. |
| **Local Sandboxed Execution Fallback** | Remote Judge0 Exclusively | Guarantees zero-config code execution locally and on free tiers without third-party API dependencies; requires strict local subprocess isolation. |
| **Foreground Practice Heartbeats** | Wall-Clock Session Elapsed Time | Accurately measures genuine cognitive engagement by ignoring idle background tabs; requires lightweight polling and debounce guards. |
| **Deterministic Rule Recommendations** | LLM-Generated Recommendations | 100% predictable, instant, zero-cost problem suggestions based on actual due dates and topic weaknesses; less open-ended than generative suggestions. |
| **Route-Level Lazy Loading** | Single Monolithic Bundle | Initial page load drops from 186 kB to 63 kB; adds minor async chunk loading state on first route transition. |
