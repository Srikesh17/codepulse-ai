CREATE TABLE IF NOT EXISTS tutor_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL
    REFERENCES practice_sessions(id) ON DELETE CASCADE,
  request_id VARCHAR(100) NOT NULL UNIQUE,
  mode VARCHAR(30) NOT NULL
    CHECK (mode IN ('socratic', 'direct_concept')),
  hint_level SMALLINT NOT NULL
    CHECK (hint_level BETWEEN 1 AND 3),
  student_message TEXT,
  code_snapshot TEXT,
  response JSONB NOT NULL,
  response_source VARCHAR(30) NOT NULL
    CHECK (response_source IN ('gemini', 'curated_fallback')),
  model_name VARCHAR(100),
  prompt_version VARCHAR(30),
  guardrail_status VARCHAR(30) NOT NULL,
  input_tokens INTEGER,
  output_tokens INTEGER,
  latency_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tutor_session_time
ON tutor_interactions(session_id, created_at DESC);

CREATE TABLE IF NOT EXISTS tutor_session_state (
  session_id UUID PRIMARY KEY
    REFERENCES practice_sessions(id) ON DELETE CASCADE,
  highest_unlocked_level SMALLINT NOT NULL DEFAULT 1
    CHECK (highest_unlocked_level BETWEEN 1 AND 3),
  total_hints INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
