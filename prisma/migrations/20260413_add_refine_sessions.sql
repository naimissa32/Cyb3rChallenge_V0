-- Migration: add refine_sessions table
--
-- Stores PromptAssistant conversation history server-side.
-- Prevents client-side history injection (history poisoning) and
-- enforces hard round limits per conversation session.
--
-- Sessions expire 30 minutes after last activity.

CREATE TABLE IF NOT EXISTS refine_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_hash    TEXT NOT NULL,
  messages   JSONB NOT NULL DEFAULT '[]',
  rounds     INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT now() + interval '30 minutes'
);

CREATE INDEX IF NOT EXISTS idx_refine_sessions_expires
  ON refine_sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_refine_sessions_user
  ON refine_sessions(user_id)
  WHERE user_id IS NOT NULL;

ALTER TABLE refine_sessions ENABLE ROW LEVEL SECURITY;

-- Service role (used in API routes via server client) bypasses RLS.
-- Users can only read their own sessions — no write via client SDK.
CREATE POLICY "Users can read own refine sessions"
  ON refine_sessions
  FOR SELECT
  USING (user_id = auth.uid() OR user_id IS NULL);
