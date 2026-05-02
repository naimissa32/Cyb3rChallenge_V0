-- ─── Session Decision Points — Psychometric Telemetry ────────────────────────
--
-- One row per IR action executed during a simulation session.
-- Powers IRT analysis in V2 once ≥200 sessions are available.
-- Written async after session completion — never blocks the session save path.
--
-- Tables affected:
--   1. session_decision_points  — new table
--   2. simulation_sessions      — add column: no schema change needed (relation only)
--
-- Safe to run multiple times (idempotent via IF NOT EXISTS).

-- ─── 1. Create table ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS session_decision_points (
  id                     TEXT        NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  session_id             TEXT        NOT NULL,
  user_id                TEXT        NOT NULL,

  -- Position
  step_index             INTEGER     NOT NULL,
  action_id              TEXT        NOT NULL,
  stage_id               TEXT        NOT NULL,

  -- Timing
  executed_at_seconds    INTEGER     NOT NULL,
  decision_time_ms       INTEGER     NOT NULL,

  -- Decision quality
  is_optimal             BOOLEAN     NOT NULL DEFAULT false,
  is_premature           BOOLEAN     NOT NULL DEFAULT false,
  hint_used              BOOLEAN     NOT NULL DEFAULT false,

  -- Trap telemetry
  trap_archetype         TEXT        NULL,           -- T1-T6 or NULL
  is_trap                BOOLEAN     NOT NULL DEFAULT false,

  -- Context at decision time
  alternatives_available TEXT[]      NOT NULL DEFAULT '{}',
  score_delta            INTEGER     NOT NULL DEFAULT 0,
  score_snapshot         INTEGER     NOT NULL,

  -- Scenario context (for IRT item calibration)
  scenario_difficulty    TEXT        NOT NULL,       -- easy | medium | hard

  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT fk_session
    FOREIGN KEY (session_id)
    REFERENCES simulation_sessions(id)
    ON DELETE CASCADE
);

-- ─── 2. Indexes (IRT query patterns) ─────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_sdp_session_id
  ON session_decision_points (session_id);

CREATE INDEX IF NOT EXISTS idx_sdp_user_id
  ON session_decision_points (user_id);

CREATE INDEX IF NOT EXISTS idx_sdp_action_id
  ON session_decision_points (action_id);

CREATE INDEX IF NOT EXISTS idx_sdp_trap_archetype
  ON session_decision_points (trap_archetype)
  WHERE trap_archetype IS NOT NULL;

-- Per-user performance on specific actions (discriminability analysis)
CREATE INDEX IF NOT EXISTS idx_sdp_user_action
  ON session_decision_points (user_id, action_id);

-- Item difficulty analysis (% of users who fell for each trap)
CREATE INDEX IF NOT EXISTS idx_sdp_action_premature
  ON session_decision_points (action_id, is_premature);

-- ─── 3. Row Level Security ────────────────────────────────────────────────────

ALTER TABLE session_decision_points ENABLE ROW LEVEL SECURITY;

-- Users can only read their own decision points
CREATE POLICY "Users read own decision points"
  ON session_decision_points
  FOR SELECT
  USING (user_id = auth.uid()::text);

-- Only server-side writes (service role) — no direct client INSERT
-- Service role bypasses RLS by default in Supabase
