# CodePulse AI — Database Schema & Architecture

CodePulse AI uses PostgreSQL (hosted on Supabase) with parameterized queries and relational integrity.

---

## 1. Entity Relationship Overview

```mermaid
erDiagram
    users ||--o{ practice_sessions : owns
    users ||--o{ user_statistics : tracks
    users ||--o{ user_activity : logs
    users ||--o{ submissions : submits
    users ||--o{ revision_schedules : schedules
    users ||--o{ daily_goals : sets
    users ||--o{ experiment_assignments : assigned
    problems ||--o{ test_cases : has
    problems ||--o{ practice_sessions : practiced_in
    problems ||--o{ submissions : evaluated_for
    problems ||--o{ revision_schedules : reviewed_in
    practice_sessions ||--o{ code_drafts : contains
    practice_sessions ||--o{ tutor_conversations : records
    revision_schedules ||--o{ revision_attempts : undergoes
    experiments ||--o{ experiment_assignments : divides
```

---

## 2. Table Specifications

### `users`
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `full_name VARCHAR(120) NOT NULL`
- `email VARCHAR(255) UNIQUE NOT NULL`
- `password_hash VARCHAR(255) NOT NULL`
- `role VARCHAR(20) DEFAULT 'student'` (`student`, `admin`)
- `created_at TIMESTAMPTZ DEFAULT NOW()`
- `updated_at TIMESTAMPTZ DEFAULT NOW()`

### `problems`
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `slug VARCHAR(160) UNIQUE NOT NULL`
- `title VARCHAR(200) NOT NULL`
- `description TEXT NOT NULL`
- `difficulty VARCHAR(20) CHECK (difficulty IN ('easy', 'medium', 'hard'))`
- `topics TEXT[] NOT NULL DEFAULT '{}'`
- `constraints JSONB NOT NULL DEFAULT '[]'`
- `examples JSONB NOT NULL DEFAULT '[]'`
- `starter_code TEXT NOT NULL`
- `function_name VARCHAR(120)`
- `is_published BOOLEAN DEFAULT TRUE`

### `test_cases`
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `problem_id UUID REFERENCES problems(id) ON DELETE CASCADE`
- `input TEXT NOT NULL`
- `expected_output TEXT NOT NULL`
- `is_hidden BOOLEAN NOT NULL DEFAULT FALSE`
- `order_index INT NOT NULL DEFAULT 0`

### `practice_sessions` & `code_drafts`
- Tracks session lifecycle (`active`, `paused`, `completed`) and persistent drafts with optimistic locking versioning (`version INT DEFAULT 1`).

### `submissions`
- Evaluated solution attempts recording `verdict` (`Accepted`, `Wrong Answer`, `Time Limit Exceeded`, `Runtime Error`), `runtime_ms`, `memory_kb`, and test score.

### `learning_events`
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `event_key VARCHAR(120) UNIQUE NOT NULL` (Idempotent event ingestion)
- `user_id UUID REFERENCES users(id)`
- `event_name VARCHAR(60) NOT NULL`
- `session_id UUID`
- `problem_id UUID`
- `metadata JSONB DEFAULT '{}'`
- `recorded_at TIMESTAMPTZ DEFAULT NOW()`

### `active_practice_heartbeats`
- Tracks verified active foreground practice duration in 30-second increments with 25s debounce guards.

### `revision_schedules` & `revision_attempts`
- Spaced repetition tracker managing intervals `[1, 3, 7, 14, 30]` and tracking outcomes (`independent`, `assisted`, `unsuccessful`, `abandoned`).

### `experiments` & `experiment_assignments`
- A/B study tracking with user-level voluntary consent, persistent 50/50 randomized assignment, and Wilson confidence interval aggregation.

### `daily_goals`
- Tracks daily problem counts, active minutes, and revision targets.

---

## 3. Database Indexes for Query Optimization

```sql
CREATE INDEX idx_problems_slug ON problems(slug);
CREATE INDEX idx_problems_difficulty ON problems(difficulty);
CREATE INDEX idx_problems_topics ON problems USING GIN(topics);
CREATE INDEX idx_test_cases_problem_id ON test_cases(problem_id);
CREATE INDEX idx_sessions_user_problem ON practice_sessions(user_id, problem_id);
CREATE INDEX idx_submissions_user_problem ON submissions(user_id, problem_id, created_at DESC);
CREATE INDEX idx_learning_events_user_time ON learning_events(user_id, recorded_at DESC);
CREATE INDEX idx_revision_schedules_due ON revision_schedules(user_id, status, next_review_at ASC);
CREATE INDEX idx_experiment_assignments_user ON experiment_assignments(experiment_id, user_id);
```
