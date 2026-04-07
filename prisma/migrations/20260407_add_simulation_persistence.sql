-- Simulation Persistence Tables
-- Add scenario library and session tracking for skill profile persistence

CREATE TABLE IF NOT EXISTS simulation_scenarios (
  id          TEXT PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,
  title       TEXT NOT NULL,
  subtitle    TEXT NOT NULL,
  narrative   TEXT NOT NULL,
  difficulty  TEXT NOT NULL,
  category    TEXT NOT NULL,
  role        TEXT,
  sector      TEXT,
  data        TEXT NOT NULL,
  "creatorId" TEXT,
  status      TEXT NOT NULL DEFAULT 'generated',
  "playCount" INTEGER NOT NULL DEFAULT 0,
  "avgScore"  DOUBLE PRECISION,
  "avgTimeSec" DOUBLE PRECISION,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sim_scenarios_creator ON simulation_scenarios ("creatorId");
CREATE INDEX IF NOT EXISTS idx_sim_scenarios_status ON simulation_scenarios (status);
CREATE INDEX IF NOT EXISTS idx_sim_scenarios_difficulty ON simulation_scenarios (difficulty);
CREATE INDEX IF NOT EXISTS idx_sim_scenarios_category ON simulation_scenarios (category);
CREATE INDEX IF NOT EXISTS idx_sim_scenarios_play_count ON simulation_scenarios ("playCount");

CREATE TABLE IF NOT EXISTS simulation_sessions (
  id            TEXT PRIMARY KEY,
  "scenarioId"  TEXT NOT NULL REFERENCES simulation_scenarios(id) ON DELETE CASCADE,
  "userId"      TEXT NOT NULL,
  score         INTEGER NOT NULL,
  "maxScore"    INTEGER NOT NULL,
  "timeSec"     INTEGER NOT NULL,
  difficulty    TEXT NOT NULL,
  outcome       TEXT NOT NULL,
  speed         INTEGER NOT NULL,
  methodology   INTEGER NOT NULL,
  "riskAssess"  INTEGER NOT NULL,
  "techDepth"   INTEGER NOT NULL,
  communication INTEGER NOT NULL,
  "actionLog"   TEXT NOT NULL,
  "actualSeq"   TEXT NOT NULL,
  "optimalSeq"  TEXT NOT NULL,
  "scorePctl"   DOUBLE PRECISION,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sim_sessions_user ON simulation_sessions ("userId");
CREATE INDEX IF NOT EXISTS idx_sim_sessions_scenario ON simulation_sessions ("scenarioId");
CREATE INDEX IF NOT EXISTS idx_sim_sessions_user_date ON simulation_sessions ("userId", "createdAt");
CREATE INDEX IF NOT EXISTS idx_sim_sessions_scenario_diff ON simulation_sessions ("scenarioId", difficulty);
