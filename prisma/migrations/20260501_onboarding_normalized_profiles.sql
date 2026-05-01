-- ─── Onboarding V1 — Normalized Profile Schema ───────────────────────────────
--
-- COLUMN NAME NOTES — existing user_profiles columns keep their original names:
--   "defaultDifficulty"   (camelCase, no @map in original schema)
--   "completedOnboarding" (camelCase, no @map in original schema)
--   "createdAt" / "updatedAt"
-- New columns use snake_case convention.

-- ─── 1. Catalog tables ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS roles (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  category        TEXT NOT NULL,
  description     TEXT NOT NULL,
  narrative_style TEXT NOT NULL,
  difficulty_base TEXT NOT NULL,
  typical_attacks TEXT[] NOT NULL DEFAULT '{}',
  metrics         TEXT[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS contexts (
  id          TEXT PRIMARY KEY,
  label       TEXT NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stacks (
  id      TEXT PRIMARY KEY,
  label   TEXT NOT NULL,
  "group" TEXT NOT NULL
);

-- ─── 2. Seed catalog data (inline, idempotent) ────────────────────────────────

INSERT INTO roles (id, name, category, description, narrative_style, difficulty_base, typical_attacks, metrics)
VALUES
  ('soc-analyst',       'SOC Analyst',          'defender',     'Monitorea SIEM y responde incidentes.',                   'logs, correlación, contención',          'medium',
    ARRAY['phishing','malware','insider-threat','ransomware','c2-traffic','credential-stuffing','lateral-movement'],
    ARRAY['detection_time','correlation_accuracy','escalation_decision','false_positive_rate','containment_time']),
  ('security-engineer', 'Security Engineer',    'builder',      'Asegura infraestructura y cloud.',                        'configuración técnica, IAM, hardening',   'medium',
    ARRAY['ssrf','k8s-rbac-misconfig','secrets-exposure','iam-misconfig','db-vulnerability','container-escape','cloud-storage-exposure'],
    ARRAY['containment_time','hardening_quality','root_cause_identification','config_errors','patch_accuracy']),
  ('devsecops',         'DevSecOps / AppSec',   'builder',      'Integra seguridad en pipelines y aplicaciones.',          'ci/cd, supply chain, IaC',               'medium',
    ARRAY['supply-chain','ci-cd-vulnerability','malicious-dependency','sql-injection','insecure-iac','secrets-in-code','api-vulnerability'],
    ARRAY['pipeline_detection_time','patching_accuracy','dependency_identification','merge_security','iac_compliance']),
  ('red-team',          'Red Team / Pentester', 'attacker',     'Simula ataques para encontrar brechas.',                  'explotación, pivoting, escalación',       'hard',
    ARRAY['ssrf-exploit','pivoting','privilege-escalation','credential-stuffing','data-exfiltration','persistence','living-off-the-land'],
    ARRAY['exploit_success_time','noise_level','attack_creativity','coverage','detection_evasion']),
  ('ciso',              'CISO / Risk Manager',  'risk-manager', 'Gestiona riesgos y comunicación estratégica.',            'estratégico, board, regulatorio',         'hard',
    ARRAY['data-breach','ransomware','insider-leak','supply-chain','regulatory-incident','apt','business-email-compromise'],
    ARRAY['decision_time','communication_clarity','risk_prioritization','business_security_balance','regulatory_compliance']),
  ('learner',           'Learner / Estudiante', 'learner',      'Aprende fundamentos de seguridad.',                       'guiado, hints, pedagógico',               'easy',
    ARRAY['basic-phishing','simple-sqli','basic-malware','ransomware-simulation','owasp-top10'],
    ARRAY['concept_comprehension','reaction_time','hint_usage','progressive_learning'])
ON CONFLICT (id) DO UPDATE SET
  name            = EXCLUDED.name,
  category        = EXCLUDED.category,
  description     = EXCLUDED.description,
  narrative_style = EXCLUDED.narrative_style,
  difficulty_base = EXCLUDED.difficulty_base,
  typical_attacks = EXCLUDED.typical_attacks,
  metrics         = EXCLUDED.metrics;

INSERT INTO contexts (id, label, description)
VALUES
  ('enterprise',  'Empresa grande',   '+500 empleados, equipo dedicado, procesos formales de IR'),
  ('medium',      'Empresa mediana',  '50–500 empleados, stack mixto, múltiples responsabilidades'),
  ('startup',     'Startup',          'Menos de 50 personas, velocidad sobre proceso, cloud-first'),
  ('independent', 'Independiente',    'Freelance, auditoría externa, consultor de seguridad'),
  ('gobierno',    'Gobierno',         'Sector público, organismos regulatorios, infraestructura crítica'),
  ('academia',    'Academia',         'Universidad, instituto de investigación, educación técnica')
ON CONFLICT (id) DO UPDATE SET
  label       = EXCLUDED.label,
  description = EXCLUDED.description;

INSERT INTO stacks (id, label, "group")
VALUES
  ('aws',             'AWS',                                      'cloud'),
  ('azure',           'Azure',                                    'cloud'),
  ('gcp',             'GCP',                                      'cloud'),
  ('oci',             'Oracle Cloud',                             'cloud'),
  ('kubernetes',      'Kubernetes',                               'infra'),
  ('docker',          'Docker',                                   'infra'),
  ('openshift',       'OpenShift',                                'infra'),
  ('linux',           'Linux',                                    'os'),
  ('windows-ad',      'Windows / Active Directory',              'os'),
  ('macos',           'macOS',                                    'os'),
  ('terraform',       'Terraform',                                'iac'),
  ('ansible',         'Ansible',                                  'iac'),
  ('pulumi',          'Pulumi',                                   'iac'),
  ('github-gitlab',   'GitHub / GitLab',                         'cicd'),
  ('jenkins',         'Jenkins',                                  'cicd'),
  ('splunk-siem',     'Splunk / SIEM',                           'siem'),
  ('elk-siem',        'ELK / SIEM',                              'siem'),
  ('sentinel-siem',   'Microsoft Sentinel',                      'siem'),
  ('crowdstrike-edr', 'CrowdStrike / EDR',                       'edr'),
  ('carbonblack-edr', 'Carbon Black / EDR',                      'edr'),
  ('okta-iam',        'Okta / IAM',                              'iam'),
  ('azure-ad',        'Azure AD / IAM',                          'iam'),
  ('on-premise',      'On-premise',                              'other'),
  ('serverless',      'Serverless (Lambda, Cloud Functions)',     'other'),
  ('iot-ot',          'IoT / OT stack',                          'other'),
  ('databases',       'Databases (MySQL, Postgres, MongoDB)',     'other'),
  ('saas',            'SaaS (O365, Google Workspace, Slack)',     'other'),
  ('networking',      'Networking (Firewalls, VPN, Zero Trust)',  'other')
ON CONFLICT (id) DO UPDATE SET
  label   = EXCLUDED.label,
  "group" = EXCLUDED."group";

-- ─── 3. Migrate user_profiles ─────────────────────────────────────────────────

-- 3a. Add new FK + enum columns (nullable initially to handle existing rows)
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS role_id          TEXT,
  ADD COLUMN IF NOT EXISTS context_id       TEXT,
  ADD COLUMN IF NOT EXISTS experience_level TEXT,
  ADD COLUMN IF NOT EXISTS preferred_format TEXT;

-- 3b. Set safe defaults for existing rows.
--     Uses the actual camelCase column names that exist in the DB.
UPDATE user_profiles
  SET role_id          = COALESCE(role_id,          'learner'),
      context_id       = COALESCE(context_id,       'startup'),
      experience_level = COALESCE(experience_level, 'junior'),
      preferred_format = COALESCE(preferred_format, 'terminal'),
      "completedOnboarding" = false
  WHERE role_id IS NULL OR context_id IS NULL OR experience_level IS NULL;

-- 3c. Apply NOT NULL now that existing rows have values
ALTER TABLE user_profiles
  ALTER COLUMN role_id          SET NOT NULL,
  ALTER COLUMN context_id       SET NOT NULL,
  ALTER COLUMN experience_level SET NOT NULL;

-- 3d. Drop old free-text columns (use actual DB column names)
ALTER TABLE user_profiles
  DROP COLUMN IF EXISTS role,
  DROP COLUMN IF EXISTS context,
  DROP COLUMN IF EXISTS stack,
  DROP COLUMN IF EXISTS "experienceYears",
  DROP COLUMN IF EXISTS available_tools;

-- 3e. CHECK constraints
ALTER TABLE user_profiles
  DROP CONSTRAINT IF EXISTS chk_experience_level,
  DROP CONSTRAINT IF EXISTS chk_preferred_format,
  DROP CONSTRAINT IF EXISTS chk_default_difficulty;

ALTER TABLE user_profiles
  ADD CONSTRAINT chk_experience_level   CHECK (experience_level IN ('junior','ssr','sr','expert')),
  ADD CONSTRAINT chk_preferred_format   CHECK (preferred_format IS NULL OR preferred_format IN ('terminal','panel')),
  ADD CONSTRAINT chk_default_difficulty CHECK ("defaultDifficulty" IN ('easy','medium','hard'));

-- 3f. FK constraints
ALTER TABLE user_profiles
  DROP CONSTRAINT IF EXISTS fk_user_profiles_role,
  DROP CONSTRAINT IF EXISTS fk_user_profiles_context;

ALTER TABLE user_profiles
  ADD CONSTRAINT fk_user_profiles_role    FOREIGN KEY (role_id)    REFERENCES roles(id),
  ADD CONSTRAINT fk_user_profiles_context FOREIGN KEY (context_id) REFERENCES contexts(id);

-- 3g. FK indexes
CREATE INDEX IF NOT EXISTS idx_user_profiles_role_id    ON user_profiles(role_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_context_id ON user_profiles(context_id);

-- ─── 4. user_stacks junction table ───────────────────────────────────────────

CREATE TABLE IF NOT EXISTS user_stacks (
  user_id  TEXT NOT NULL,
  stack_id TEXT NOT NULL,
  PRIMARY KEY (user_id, stack_id),
  FOREIGN KEY (stack_id) REFERENCES stacks(id)
);

CREATE INDEX IF NOT EXISTS idx_user_stacks_user_id  ON user_stacks(user_id);
CREATE INDEX IF NOT EXISTS idx_user_stacks_stack_id ON user_stacks(stack_id);

-- ─── 5. simulation_sessions — add role_id ────────────────────────────────────

ALTER TABLE simulation_sessions
  ADD COLUMN IF NOT EXISTS role_id TEXT;

CREATE INDEX IF NOT EXISTS idx_simulation_sessions_role_id ON simulation_sessions(role_id);

-- ─── 6. RLS policies ─────────────────────────────────────────────────────────

ALTER TABLE roles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE contexts ENABLE ROW LEVEL SECURITY;
ALTER TABLE stacks   ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'roles' AND policyname = 'Anyone can read roles') THEN
    CREATE POLICY "Anyone can read roles" ON roles FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'contexts' AND policyname = 'Anyone can read contexts') THEN
    CREATE POLICY "Anyone can read contexts" ON contexts FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'stacks' AND policyname = 'Anyone can read stacks') THEN
    CREATE POLICY "Anyone can read stacks" ON stacks FOR SELECT USING (true);
  END IF;
END $$;

ALTER TABLE user_stacks ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_stacks' AND policyname = 'Users manage own stacks') THEN
    CREATE POLICY "Users manage own stacks"
      ON user_stacks
      USING (user_id = auth.uid()::text)
      WITH CHECK (user_id = auth.uid()::text);
  END IF;
END $$;
