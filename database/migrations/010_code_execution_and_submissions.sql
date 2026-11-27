CREATE TABLE IF NOT EXISTS problem_test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  input_data JSONB NOT NULL,
  expected_output JSONB NOT NULL,
  visibility VARCHAR(20) NOT NULL CHECK (visibility IN ('public', 'hidden')),
  comparator VARCHAR(40) NOT NULL DEFAULT 'exact',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_test_cases_problem
  ON problem_test_cases(problem_id, visibility, display_order);

CREATE TABLE IF NOT EXISTS execution_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES practice_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  request_id UUID NOT NULL UNIQUE,
  job_type VARCHAR(30) NOT NULL DEFAULT 'run' CHECK (job_type IN ('run', 'custom', 'submission')),
  code_snapshot TEXT NOT NULL,
  language VARCHAR(30) NOT NULL DEFAULT 'python',
  status VARCHAR(30) NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed', 'timed_out')),
  verdict VARCHAR(40),
  passed_tests INTEGER NOT NULL DEFAULT 0,
  total_tests INTEGER NOT NULL DEFAULT 0,
  results JSONB DEFAULT '[]'::jsonb,
  error_message TEXT,
  runtime_ms INTEGER,
  memory_kb INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_execution_jobs_session
  ON execution_jobs(session_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_execution_jobs_user_status
  ON execution_jobs(user_id, status);

CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES practice_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  request_id UUID NOT NULL UNIQUE,
  code_snapshot TEXT NOT NULL,
  language VARCHAR(30) NOT NULL DEFAULT 'python',
  status VARCHAR(30) NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed', 'timed_out')),
  verdict VARCHAR(40),
  passed_tests INTEGER NOT NULL DEFAULT 0,
  total_tests INTEGER NOT NULL DEFAULT 0,
  runtime_ms INTEGER,
  memory_kb INTEGER,
  public_results JSONB DEFAULT '[]'::jsonb,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_submissions_session_time
  ON submissions(session_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_submissions_user_problem
  ON submissions(user_id, problem_id, created_at DESC);

CREATE TABLE IF NOT EXISTS student_problem_progress (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'attempted' CHECK (status IN ('attempted', 'solved')),
  first_solved_at TIMESTAMPTZ,
  last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accepted_submissions INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, problem_id)
);

CREATE INDEX IF NOT EXISTS idx_student_progress_user
  ON student_problem_progress(user_id, status);
