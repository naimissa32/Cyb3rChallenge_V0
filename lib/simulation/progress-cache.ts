/**
 * User Progress Cache — personalization engine
 *
 * Maintains a single denormalized row per user (UserProgressCache) that
 * aggregates performance stats by category, tag exposure, and recent history.
 *
 * This cache is the source of truth for the recommendation pipeline:
 * - POST /api/simulation/sessions → calls upsertProgressCache after saving a session
 * - POST /api/simulation/suggest  → calls buildProgressBlock to enrich the LLM prompt
 * - POST /api/simulation/generate → same
 */

import { prisma } from "@/lib/db/client"

// ─── Constants ────────────────────────────────────────────────────────────────

/**
 * Unified scenario category taxonomy — 11 canonical values.
 * Must stay in sync with ClassifierCategory in intent-classifier.ts.
 * Used to compute untouchedCategories for the recommendation engine.
 */
const ALL_CATEGORIES = [
  "cloud",
  "identity",
  "appsec",
  "network",
  "supply-chain",
  "social-eng",
  "ransomware",
  "crypto",
  "ai-security",
  "ot-ics",
  "soc-ops",
] as const

/** Human-readable labels for prompt injection — Haiku sees these, not the raw IDs. */
const CATEGORY_LABELS: Record<string, string> = {
  "cloud":        "Cloud Infrastructure",
  "identity":     "Identity & IAM",
  "appsec":       "App & API Security",
  "network":      "Network & Lateral Movement",
  "supply-chain": "Supply Chain",
  "social-eng":   "Social Engineering",
  "ransomware":   "Ransomware & Extortion",
  "crypto":       "Cryptographic Attacks",
  "ai-security":  "AI/LLM Security",
  "ot-ics":       "OT/ICS Systems",
  "soc-ops":      "SOC Operations & Detection",
}

/**
 * High-signal cross-cutting techniques tracked via scenario tags.
 * These are orthogonal to categories — a cloud scenario and a supply-chain scenario
 * can both exercise lateral-movement. Used to surface skill gaps that category stats alone miss.
 */
const KEY_SKILL_TAGS = [
  "lateral-movement",
  "privilege-escalation",
  "persistence",
  "data-exfiltration",
  "detection-evasion",
  "container-escape",
  "credential-theft",
  "token-abuse",
  "threat-hunting",
  "forensics",
  "incident-response",
] as const

/** Maximum recent slugs to keep in the circular buffer. */
const MAX_RECENT_SLUGS = 10

/** Minimum plays before a category is eligible to be "strongest". */
const MIN_PLAYS_FOR_STRONGEST = 2

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * Per-category aggregated performance stats.
 * All numeric averages use incremental running average to stay accurate
 * without storing unbounded sums.
 */
export interface CategoryStat {
  plays: number
  wins: number          // outcome === "success"
  avgScorePct: number   // 0-100: (score / maxScore) * 100
  avgSpeed: number      // 0-100
  avgMethodology: number
  avgRiskAssess: number
  avgTechDepth: number
  avgComm: number
  lastPlayedAt: string  // ISO date
}

type CategoryStatsMap = Partial<Record<string, CategoryStat>>
type TagExposureMap = Record<string, number>

/** Input passed to upsertProgressCache by the sessions route. */
export interface ProgressCacheInput {
  userId: string
  scenarioId: string
  scenarioSlug: string
  scenarioCategory: string
  score: number
  maxScore: number
  timeSec: number
  outcome: "success" | "failed" | "timeout"
  speed: number
  methodology: number
  riskAssess: number
  techDepth: number
  communication: number
}

// ─── Running average helper ───────────────────────────────────────────────────

/**
 * Incremental running average: given the OLD average over (n-1) values,
 * returns the new average including the new value as the nth entry.
 */
function runningAvg(oldAvg: number, newValue: number, newN: number): number {
  if (newN <= 1) return newValue
  return (oldAvg * (newN - 1) + newValue) / newN
}

// ─── Core upsert function ─────────────────────────────────────────────────────

/**
 * Reads the current UserProgressCache for a user, merges the new session data,
 * and upserts the row. Designed to be called non-blocking after session save.
 *
 * Never throws — all errors are swallowed so a cache failure cannot break
 * the session save response.
 */
export async function upsertProgressCache(input: ProgressCacheInput): Promise<void> {
  try {
    // ── Fetch current cache and scenario tags in parallel ──────────────────
    const [existing, scenario] = await Promise.all([
      prisma.userProgressCache.findUnique({ where: { userId: input.userId } }),
      prisma.simulationScenario.findUnique({
        where: { id: input.scenarioId },
        select: { tags: true },
      }),
    ])

    // ── Parse existing JSON fields ─────────────────────────────────────────
    let categoryStats: CategoryStatsMap = {}
    let tagExposure: TagExposureMap = {}

    if (existing) {
      try { categoryStats = JSON.parse(existing.categoryStats) as CategoryStatsMap } catch { /* keep empty */ }
      try { tagExposure = JSON.parse(existing.tagExposure) as TagExposureMap } catch { /* keep empty */ }
    }

    // ── Update category stats ──────────────────────────────────────────────
    const cat = input.scenarioCategory
    const scorePct = input.maxScore > 0 ? (input.score / input.maxScore) * 100 : 0
    const isWin = input.outcome === "success"

    const prev = categoryStats[cat]
    const newPlays = (prev?.plays ?? 0) + 1

    categoryStats[cat] = {
      plays: newPlays,
      wins: (prev?.wins ?? 0) + (isWin ? 1 : 0),
      avgScorePct:    runningAvg(prev?.avgScorePct    ?? 0, scorePct,             newPlays),
      avgSpeed:       runningAvg(prev?.avgSpeed       ?? 0, input.speed,          newPlays),
      avgMethodology: runningAvg(prev?.avgMethodology ?? 0, input.methodology,    newPlays),
      avgRiskAssess:  runningAvg(prev?.avgRiskAssess  ?? 0, input.riskAssess,     newPlays),
      avgTechDepth:   runningAvg(prev?.avgTechDepth   ?? 0, input.techDepth,      newPlays),
      avgComm:        runningAvg(prev?.avgComm        ?? 0, input.communication,  newPlays),
      lastPlayedAt: new Date().toISOString(),
    }

    // ── Update tag exposure ────────────────────────────────────────────────
    for (const tag of scenario?.tags ?? []) {
      tagExposure[tag] = (tagExposure[tag] ?? 0) + 1
    }

    // ── Derive weakest / strongest category ───────────────────────────────
    const playedEntries = Object.entries(categoryStats).filter(
      ([, s]) => s !== undefined && s.plays >= 1
    ) as [string, CategoryStat][]

    const weakestCategory = playedEntries.length > 0
      ? playedEntries.reduce((worst, [k, s]) =>
          s.avgScorePct < (categoryStats[worst]?.avgScorePct ?? Infinity) ? k : worst,
          playedEntries[0]![0]
        )
      : null

    const strongestCategory = playedEntries.filter(([, s]) => s.plays >= MIN_PLAYS_FOR_STRONGEST).length > 0
      ? playedEntries
          .filter(([, s]) => s.plays >= MIN_PLAYS_FOR_STRONGEST)
          .reduce((best, [k, s]) =>
            s.avgScorePct > (categoryStats[best]?.avgScorePct ?? -Infinity) ? k : best,
            playedEntries.filter(([, s]) => s.plays >= MIN_PLAYS_FOR_STRONGEST)[0]![0]
          )
      : null

    // ── Untouched categories ───────────────────────────────────────────────
    const touchedCategories = new Set(
      playedEntries.map(([k]) => k)
    )
    const untouchedCategories = ALL_CATEGORIES.filter((c) => !touchedCategories.has(c))

    // ── Recent slugs (circular buffer, newest first) ───────────────────────
    const existingRecentSlugs = existing?.recentSlugs ?? []
    const recentSlugs = [
      input.scenarioSlug,
      ...existingRecentSlugs.filter((s) => s !== input.scenarioSlug),
    ].slice(0, MAX_RECENT_SLUGS)

    // ── Global totals ──────────────────────────────────────────────────────
    const totalSessions    = (existing?.totalSessions    ?? 0) + 1
    const totalPlaytimeSec = (existing?.totalPlaytimeSec ?? 0) + input.timeSec

    // ── Upsert ─────────────────────────────────────────────────────────────
    await prisma.userProgressCache.upsert({
      where: { userId: input.userId },
      create: {
        userId: input.userId,
        categoryStats:       JSON.stringify(categoryStats),
        tagExposure:         JSON.stringify(tagExposure),
        untouchedCategories,
        weakestCategory,
        strongestCategory,
        recentSlugs,
        totalSessions,
        totalPlaytimeSec,
        lastPlayedAt: new Date(),
      },
      update: {
        categoryStats:       JSON.stringify(categoryStats),
        tagExposure:         JSON.stringify(tagExposure),
        untouchedCategories,
        weakestCategory,
        strongestCategory,
        recentSlugs,
        totalSessions,
        totalPlaytimeSec,
        lastPlayedAt: new Date(),
      },
    })
  } catch (err) {
    // Non-fatal: cache failure must never break the session save flow
    console.error("[progress-cache] upsertProgressCache failed (non-fatal):", err)
  }
}

// ─── Prompt block builder ─────────────────────────────────────────────────────

/** Shape returned by prisma.userProgressCache.findUnique */
type CacheRow = {
  categoryStats: string
  tagExposure: string
  untouchedCategories: string[]
  weakestCategory: string | null
  strongestCategory: string | null
  recentSlugs: string[]
  totalSessions: number
}

/**
 * Builds the [TRAINEE HISTORY] context block injected into Haiku/Sonnet prompts.
 *
 * Two-tier personalization:
 *   Tier 1 — Category vectors: what attack domains the user has/hasn't practiced
 *   Tier 2 — Skill tags: cross-cutting techniques never encountered across any scenario
 *
 * Designed to be informative but token-efficient (~100-150 tokens max).
 * Returns null when there is no history yet (first-time user).
 */
export function buildProgressBlock(cache: CacheRow | null): string | null {
  if (!cache || cache.totalSessions === 0) return null

  let categoryStats: CategoryStatsMap = {}
  let tagExposure: TagExposureMap = {}
  try { categoryStats = JSON.parse(cache.categoryStats) as CategoryStatsMap } catch { /* ok */ }
  try { tagExposure = JSON.parse(cache.tagExposure) as TagExposureMap } catch { /* ok */ }

  const label = (id: string) => CATEGORY_LABELS[id] ?? id

  const lines: string[] = []

  // ── Tier 1a: Strongest category ───────────────────────────────────────────
  if (cache.strongestCategory) {
    const s = categoryStats[cache.strongestCategory]
    if (s) {
      lines.push(`STRENGTH: ${label(cache.strongestCategory)} (${s.plays} plays, ${Math.round(s.avgScorePct)}% avg score)`)
    }
  }

  // ── Tier 1b: Weakest category (only if different from strongest) ──────────
  if (cache.weakestCategory && cache.weakestCategory !== cache.strongestCategory) {
    const s = categoryStats[cache.weakestCategory]
    if (s && s.plays >= 1) {
      const weakDims: string[] = []
      if (s.avgRiskAssess < 50)  weakDims.push(`low risk assessment: ${Math.round(s.avgRiskAssess)}/100`)
      if (s.avgMethodology < 50) weakDims.push(`low methodology: ${Math.round(s.avgMethodology)}/100`)
      if (s.avgTechDepth < 50)   weakDims.push(`low technical depth: ${Math.round(s.avgTechDepth)}/100`)

      const detail = weakDims.length > 0 ? ` — ${weakDims[0]}` : ""
      lines.push(
        `WEAK AREA: ${label(cache.weakestCategory)} (${s.plays} play${s.plays > 1 ? "s" : ""}, ${Math.round(s.avgScorePct)}% avg score${detail})`
      )
    }
  }

  // ── Tier 1c: Never-practiced attack vectors ───────────────────────────────
  if (cache.untouchedCategories.length > 0) {
    const untouchedLabels = cache.untouchedCategories.map(label)
    lines.push(`NEVER PRACTICED VECTORS: ${untouchedLabels.join(", ")}`)
  }

  // ── Tier 2: Skill gap — cross-cutting techniques never encountered ─────────
  // These are orthogonal to categories: a user with 10 cloud plays may have
  // never practiced lateral-movement or forensics techniques.
  const untouchedSkills = KEY_SKILL_TAGS.filter((tag) => !tagExposure[tag])
  if (untouchedSkills.length > 0) {
    lines.push(`SKILL GAP: Never encountered ${untouchedSkills.slice(0, 3).join(", ")} techniques`)
  }

  // ── Recent slugs (avoid immediate repeat) — show last 3 ──────────────────
  if (cache.recentSlugs.length > 0) {
    const recent = cache.recentSlugs.slice(0, 3).join(", ")
    lines.push(`AVOID REPEATING: ${recent}`)
  }

  if (lines.length === 0) return null

  return `[TRAINEE HISTORY]\n${lines.join("\n")}\n[END TRAINEE HISTORY]`
}

// ─── Fetcher (for use in route handlers) ─────────────────────────────────────

/**
 * Fetches the UserProgressCache for a user.
 * Returns null if no cache exists yet (new user with no sessions).
 */
export async function fetchProgressCache(userId: string): Promise<CacheRow | null> {
  try {
    return await prisma.userProgressCache.findUnique({
      where: { userId },
      select: {
        categoryStats: true,
        tagExposure: true,
        untouchedCategories: true,
        weakestCategory: true,
        strongestCategory: true,
        recentSlugs: true,
        totalSessions: true,
      },
    })
  } catch {
    return null
  }
}
