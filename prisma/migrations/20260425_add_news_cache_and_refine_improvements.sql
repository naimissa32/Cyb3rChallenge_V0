-- Migration: add news_cache table + refine_sessions improvements
--
-- 1. news_cache: DB-backed news storage that survives server restarts.
--    Populated by the /api/cron/refresh-news endpoint every 2 hours.
-- 2. refine_sessions.tavily_used: guards against multiple Tavily searches
--    per coaching session (max 1 per session).
-- 3. Apply the base refine_sessions table if not already applied
--    (in case the 20260413 migration was not run).

-- ─── refine_sessions (idempotent) ────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS refine_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    TEXT REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_hash    TEXT NOT NULL,
  messages   JSONB NOT NULL DEFAULT '[]',
  rounds     INT  NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT now() + interval '30 minutes'
);

CREATE INDEX IF NOT EXISTS idx_refine_sessions_expires
  ON refine_sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_refine_sessions_user
  ON refine_sessions(user_id)
  WHERE user_id IS NOT NULL;

ALTER TABLE refine_sessions ENABLE ROW LEVEL SECURITY;

-- Service role bypasses RLS. Users can only read their own sessions.
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'refine_sessions'
    AND policyname = 'Users can read own refine sessions'
  ) THEN
    CREATE POLICY "Users can read own refine sessions"
      ON refine_sessions FOR SELECT
      USING (user_id = auth.uid()::text OR user_id IS NULL);
  END IF;
END $$;

-- ─── refine_sessions: add tavily_used column ─────────────────────────────────

ALTER TABLE refine_sessions
  ADD COLUMN IF NOT EXISTS tavily_used BOOLEAN NOT NULL DEFAULT false;

-- ─── news_cache ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS news_cache (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  category   TEXT NOT NULL UNIQUE,
  items      JSONB NOT NULL DEFAULT '[]',
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT now() + interval '2 hours'
);

CREATE INDEX IF NOT EXISTS idx_news_cache_expires
  ON news_cache(expires_at);

ALTER TABLE news_cache ENABLE ROW LEVEL SECURITY;

-- News cache is read-only for all authenticated users (public content).
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'news_cache'
    AND policyname = 'Anyone can read news cache'
  ) THEN
    CREATE POLICY "Anyone can read news cache"
      ON news_cache FOR SELECT
      USING (true);
  END IF;
END $$;
