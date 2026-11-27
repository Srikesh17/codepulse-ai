# CodePulse AI — Metrics Specification & Definitions

## 1. Core Learning Metrics

### 1.1 Problems Solved
- **Definition:** Count of distinct algorithmic problems for which the authenticated student has at least one verified `Accepted` submission.
- **Formula:** $\text{Problems Solved} = |\{p \in \text{Problems} \mid \exists s \in \text{Submissions}(p) \text{ with } s.\text{verdict} = \text{'Accepted'}\}|$
- **Integrity Rule:** Repeated solves to the same problem do not inflate this metric.

### 1.2 Submission Accuracy / Acceptance Rate
- **Definition:** Proportion of completed evaluated submissions that achieved an `Accepted` verdict.
- **Numerator:** Count of submissions with `verdict = 'Accepted'`.
- **Denominator:** Total completed evaluated submissions (excluding manual snapshots, cancelled jobs, and infrastructure errors).
- **Insufficient Data:** If denominator is 0, returns `null` (displayed as `—`), never a false `0%`.

### 1.3 Independent Solve Rate
- **Definition:** Percentage of first-time problem-solving sessions reaching an `Accepted` verdict where zero AI tutor hints were delivered prior to the first accepted submission.
- **Numerator:** First-solve sessions with zero pre-acceptance tutor interactions.
- **Denominator:** Total first-solve sessions.
- **Limitation Note:** Zero recorded hints indicates zero platform AI assistance; external resources cannot be ruled out.

### 1.4 Hint Dependency
- **Definition:** Average delivered hints per solved problem.
- **Formula:** $\text{Total Delivered Hints} / \max(\text{Problems Solved}, 1)$.
- **Distribution:** Level 1 (Guided Thinking), Level 2 (Concept Direction), Level 3 (Implementation Guidance). Blocked or failed requests are strictly excluded.

### 1.5 Active Practice Duration
- **Definition:** Estimated active editor practice time measured via 30-second bounded client heartbeats.
- **Guards:** Inactivity timeout (120s), browser visibility check (paused on tab hide), rate limiting (15s per-session min interval), duration cap (60s max per heartbeat).
