-- ─── Unified Category Taxonomy Migration ─────────────────────────────────────
--
-- Renames legacy category values to the new 11-category unified taxonomy.
--
-- Changes:
--   "web-api"      → "appsec"   (renamed for consistency with classifier domain)
--   "apt-zero-day" → "network"  (was a sophistication level, not a domain; closest generic)
--   "container"    → "cloud"    (container attacks are cloud-layer; tracked via tags now)
--
-- Tables affected:
--   1. simulation_scenarios.category          (freetext column)
--   2. simulation_sessions.scenario_category  (denormalized from scenario.category)
--   3. user_progress_cache.category_stats     (JSONB — key rename)
--   4. user_progress_cache.untouched_categories (TEXT[] — element rename)
--   5. user_progress_cache.weakest_category   (nullable TEXT — value rename)
--   6. user_progress_cache.strongest_category (nullable TEXT — value rename)
--
-- Safe to run multiple times (idempotent via CASE/replace logic).

-- ─── 1. simulation_scenarios ─────────────────────────────────────────────────

UPDATE simulation_scenarios
SET category = CASE
  WHEN category = 'web-api'      THEN 'appsec'
  WHEN category = 'apt-zero-day' THEN 'network'
  WHEN category = 'container'    THEN 'cloud'
  ELSE category
END
WHERE category IN ('web-api', 'apt-zero-day', 'container');

-- ─── 2. simulation_sessions.scenario_category ────────────────────────────────

UPDATE simulation_sessions
SET scenario_category = CASE
  WHEN scenario_category = 'web-api'      THEN 'appsec'
  WHEN scenario_category = 'apt-zero-day' THEN 'network'
  WHEN scenario_category = 'container'    THEN 'cloud'
  ELSE scenario_category
END
WHERE scenario_category IN ('web-api', 'apt-zero-day', 'container');

-- ─── 3. user_progress_cache.category_stats (JSONB key rename) ────────────────
-- Renames keys inside the JSON object. Each replace is chained.
-- Safe: replace on text representation only changes exact key names.

UPDATE user_progress_cache
SET category_stats = replace(
  replace(
    replace(category_stats, '"web-api":', '"appsec":'),
    '"apt-zero-day":',   '"network":'
  ),
  '"container":',   '"cloud":'
)
WHERE category_stats LIKE '%"web-api":%'
   OR category_stats LIKE '%"apt-zero-day":%'
   OR category_stats LIKE '%"container":%';

-- ─── 4. user_progress_cache.untouched_categories (TEXT[] element rename) ─────

UPDATE user_progress_cache
SET untouched_categories = array_replace(
  array_replace(
    array_replace(untouched_categories, 'web-api',      'appsec'),
    'apt-zero-day', 'network'
  ),
  'container',    'cloud'
)
WHERE 'web-api'      = ANY(untouched_categories)
   OR 'apt-zero-day' = ANY(untouched_categories)
   OR 'container'    = ANY(untouched_categories);

-- ─── 5. user_progress_cache.weakest_category ─────────────────────────────────

UPDATE user_progress_cache
SET weakest_category = CASE
  WHEN weakest_category = 'web-api'      THEN 'appsec'
  WHEN weakest_category = 'apt-zero-day' THEN 'network'
  WHEN weakest_category = 'container'    THEN 'cloud'
  ELSE weakest_category
END
WHERE weakest_category IN ('web-api', 'apt-zero-day', 'container');

-- ─── 6. user_progress_cache.strongest_category ───────────────────────────────

UPDATE user_progress_cache
SET strongest_category = CASE
  WHEN strongest_category = 'web-api'      THEN 'appsec'
  WHEN strongest_category = 'apt-zero-day' THEN 'network'
  WHEN strongest_category = 'container'    THEN 'cloud'
  ELSE strongest_category
END
WHERE strongest_category IN ('web-api', 'apt-zero-day', 'container');
