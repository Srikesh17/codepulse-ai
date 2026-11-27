CREATE TABLE IF NOT EXISTS learning_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key VARCHAR(180) UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id UUID REFERENCES practice_sessions(id) ON DELETE SET NULL,
  problem_id UUID REFERENCES problems(id) ON DELETE SET NULL,
  event_type VARCHAR(80) NOT NULL,
  event_source VARCHAR(30) NOT NULL CHECK (event_source IN ('server', 'client')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_events_user_time ON learning_events(user_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_learning_events_type_time ON learning_events(event_type, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_learning_events_session ON learning_events(session_id);

CREATE TABLE IF NOT EXISTS active_practice_heartbeats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES practice_sessions(id) ON DELETE CASCADE,
  duration_seconds INTEGER NOT NULL DEFAULT 30,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_practice_heartbeats_user_time ON active_practice_heartbeats(user_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS revision_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  cycle_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  current_stage SMALLINT NOT NULL DEFAULT 0 CHECK (current_stage BETWEEN 0 AND 4),
  next_review_at TIMESTAMPTZ,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
  successful_reviews INTEGER NOT NULL DEFAULT 0,
  failed_reviews INTEGER NOT NULL DEFAULT 0,
  last_reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, problem_id)
);

CREATE INDEX IF NOT EXISTS idx_revision_schedules_due ON revision_schedules(user_id, status, next_review_at);

CREATE TABLE IF NOT EXISTS revision_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES revision_schedules(id) ON DELETE CASCADE,
  session_id UUID NOT NULL UNIQUE REFERENCES practice_sessions(id) ON DELETE CASCADE,
  submission_id UUID UNIQUE REFERENCES submissions(id) ON DELETE SET NULL,
  revision_stage SMALLINT NOT NULL,
  outcome VARCHAR(30) NOT NULL DEFAULT 'in_progress' CHECK (outcome IN ('in_progress', 'independent_success', 'assisted_success', 'unsuccessful', 'abandoned')),
  hints_used INTEGER NOT NULL DEFAULT 0,
  scheduled_at TIMESTAMPTZ NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_revision_attempts_schedule ON revision_attempts(schedule_id);

CREATE TABLE IF NOT EXISTS experiments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_key VARCHAR(120) UNIQUE NOT NULL,
  name VARCHAR(200) NOT NULL,
  hypothesis TEXT NOT NULL,
  primary_metric VARCHAR(100) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'completed')),
  configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS experiment_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id UUID NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  variant VARCHAR(30) NOT NULL CHECK (variant IN ('socratic', 'direct_concept')),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  first_exposed_at TIMESTAMPTZ,
  withdrawn_at TIMESTAMPTZ,
  UNIQUE (experiment_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_experiment_assignments_user ON experiment_assignments(user_id);

CREATE TABLE IF NOT EXISTS daily_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_problems INTEGER NOT NULL DEFAULT 2,
  target_minutes INTEGER NOT NULL DEFAULT 30,
  target_revisions INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id)
);

INSERT INTO experiments (experiment_key, name, hypothesis, primary_metric, status, configuration, started_at)
VALUES (
  'socratic_vs_direct_concept',
  'Socratic Guidance vs Direct-Concept Instruction on Delayed Recall',
  'Socratic diagnostic questioning improves Day 7 independent revision success compared to direct conceptual explanations.',
  'day_7_independent_revision_success',
  'active',
  '{"variants": ["socratic", "direct_concept"], "allocation": [0.5, 0.5], "observationWindowDays": 7}'::jsonb,
  NOW()
)
ON CONFLICT (experiment_key) DO NOTHING;
