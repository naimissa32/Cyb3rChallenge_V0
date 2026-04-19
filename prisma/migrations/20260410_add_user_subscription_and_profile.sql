-- User Profile + User Subscription tables
-- Adds onboarding profile storage and tier tracking with free-tier AI generation quota

CREATE TABLE IF NOT EXISTS user_profiles (
  id                    TEXT PRIMARY KEY,
  "userId"              TEXT NOT NULL UNIQUE,
  role                  TEXT NOT NULL,
  context               TEXT NOT NULL,
  stack                 TEXT[] NOT NULL DEFAULT '{}',
  "experienceYears"     TEXT NOT NULL,
  "defaultDifficulty"   TEXT NOT NULL DEFAULT 'medium',
  "completedOnboarding" BOOLEAN NOT NULL DEFAULT true,
  "createdAt"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_userid ON user_profiles ("userId");

CREATE TABLE IF NOT EXISTS user_subscriptions (
  id                     TEXT PRIMARY KEY,
  "userId"               TEXT NOT NULL UNIQUE,
  tier                   TEXT NOT NULL DEFAULT 'free',
  status                 TEXT NOT NULL DEFAULT 'active',
  provider               TEXT,
  "externalId"           TEXT,
  "currentPeriodStart"   TIMESTAMP(3),
  "currentPeriodEnd"     TIMESTAMP(3),
  "freeGenerationsUsed"  INTEGER NOT NULL DEFAULT 0,
  "createdAt"            TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"            TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_userid ON user_subscriptions ("userId");
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_tier ON user_subscriptions (tier);

-- Idempotent column add for databases that may have a pre-existing table
ALTER TABLE user_subscriptions ADD COLUMN IF NOT EXISTS "freeGenerationsUsed" INTEGER NOT NULL DEFAULT 0;
