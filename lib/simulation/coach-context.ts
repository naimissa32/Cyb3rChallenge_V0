/**
 * Coach Context Builder
 *
 * Queries the database to build a personalized context block for the coaching
 * assistant (Haiku). Injected into the system prompt on the first round of
 * every coaching session so the model "knows" the trainee before talking to them.
 *
 * Cost: ~2 indexed DB queries, <50ms. Output: ~400 tokens added to system prompt.
 */

import { prisma } from "@/lib/db/client"

// ─── Types ────────────────────────────────────────────────────────────────────

interface SkillAverage {
  speed: number
  methodology: number
  riskAssess: number
  techDepth: number
  communication: number
}

interface SessionSummary {
  title: string
  category: string
  difficulty: string
  scorePercent: number
  weakestDimension: string
}

// All known categories for gap detection
const ALL_CATEGORIES = [
  "cloud",
  "container",
  "ransomware",
  "network",
  "identity",
  "web-api",
  "supply-chain",
  "apt-zero-day",
] as const

// ─── Helpers ──────────────────────────────────────────────────────────────────

function avg(values: number[]): number {
  if (values.length === 0) return 0
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length)
}

function weakestDimension(skills: SkillAverage): string {
  const entries = Object.entries(skills) as [keyof SkillAverage, number][]
  const sorted = entries.sort(([, a], [, b]) => a - b)
  const labels: Record<keyof SkillAverage, string> = {
    speed: "response speed",
    methodology: "IR methodology",
    riskAssess: "risk assessment",
    techDepth: "technical depth",
    communication: "communication",
  }
  return labels[sorted[0][0]]
}

function strongestDimension(skills: SkillAverage): string {
  const entries = Object.entries(skills) as [keyof SkillAverage, number][]
  const sorted = entries.sort(([, a], [, b]) => b - a)
  const labels: Record<keyof SkillAverage, string> = {
    speed: "response speed",
    methodology: "IR methodology",
    riskAssess: "risk assessment",
    techDepth: "technical depth",
    communication: "communication",
  }
  return labels[sorted[0][0]]
}

/**
 * Sanitize a user-controlled string before embedding in a prompt.
 * Strips characters that could be used for prompt injection.
 */
function sanitizeField(value: string, maxLength = 120): string {
  return value
    .replace(/[^\w\s\-,./()]/g, "")
    .replace(/\s{2,}/g, " ")
    .slice(0, maxLength)
    .trim()
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Build a personalized context block for the coaching system prompt.
 * Returns an empty string if the user has no profile or sessions yet.
 */
export async function buildUserContext(userId: string): Promise<string> {
  const [profile, sessions] = await Promise.all([
    prisma.userProfile.findUnique({
      where: { userId },
      select: {
        roleId: true,
        role: { select: { name: true } },
        sector: true,
        contextId: true,
        experienceLevel: true,
        defaultDifficulty: true,
        regulations: true,
        stacks: { select: { stackId: true } },
      },
    }),
    prisma.simulationSession.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        score: true,
        maxScore: true,
        difficulty: true,
        speed: true,
        methodology: true,
        riskAssess: true,
        techDepth: true,
        communication: true,
        scenario: {
          select: { title: true, category: true },
        },
      },
    }),
  ])

  // No data yet — return empty, Haiku will use generic coaching behavior
  if (!profile && sessions.length === 0) return ""

  const lines: string[] = ["[TRAINEE PROFILE]"]

  // ── Identity block ──────────────────────────────────────────────────────────
  if (profile) {
    const roleName = sanitizeField(profile.role?.name ?? profile.roleId)
    const sector = profile.sector ? sanitizeField(profile.sector) : null
    const regulations = profile.regulations
      .map((r) => sanitizeField(r))
      .filter(Boolean)
      .join(", ")

    lines.push(`Role: ${roleName}`)
    if (sector) lines.push(`Sector: ${sector}`)
    if (regulations) lines.push(`Regulations: ${regulations}`)
    lines.push(`Preferred difficulty: ${sanitizeField(profile.defaultDifficulty)}`)
    if (profile.stacks.length > 0) {
      lines.push(`Tech stack: ${profile.stacks.map((s) => sanitizeField(s.stackId)).join(", ")}`)
    }
  }

  // ── Training history ────────────────────────────────────────────────────────
  if (sessions.length === 0) {
    lines.push("")
    lines.push("TRAINING HISTORY: No sessions yet — this is the trainee's first challenge.")
    return lines.join("\n")
  }

  // Compute skill averages across all retrieved sessions
  const skillAvg: SkillAverage = {
    speed:         avg(sessions.map((s) => s.speed)),
    methodology:   avg(sessions.map((s) => s.methodology)),
    riskAssess:    avg(sessions.map((s) => s.riskAssess)),
    techDepth:     avg(sessions.map((s) => s.techDepth)),
    communication: avg(sessions.map((s) => s.communication)),
  }

  // Per-session summaries
  const summaries: SessionSummary[] = sessions.map((s) => {
    const scorePercent = s.maxScore > 0 ? Math.round((s.score / s.maxScore) * 100) : 0
    const sessionSkills: SkillAverage = {
      speed: s.speed,
      methodology: s.methodology,
      riskAssess: s.riskAssess,
      techDepth: s.techDepth,
      communication: s.communication,
    }
    return {
      title: sanitizeField(s.scenario.title, 60),
      category: sanitizeField(s.scenario.category),
      difficulty: sanitizeField(s.difficulty),
      scorePercent,
      weakestDimension: weakestDimension(sessionSkills),
    }
  })

  // Categories practiced and never practiced
  const practicedMap: Record<string, number> = {}
  for (const s of summaries) {
    practicedMap[s.category] = (practicedMap[s.category] ?? 0) + 1
  }
  const neverPracticed = ALL_CATEGORIES.filter((c) => !practicedMap[c])

  lines.push("")
  lines.push(`TRAINING HISTORY (last ${summaries.length} sessions):`)
  summaries.forEach((s, i) => {
    lines.push(
      `${i + 1}. "${s.title}" · ${s.difficulty} · ${s.scorePercent}% · Weak: ${s.weakestDimension}`
    )
  })

  lines.push("")
  lines.push("SKILL PROFILE (average):")
  lines.push(
    `  speed: ${skillAvg.speed} | methodology: ${skillAvg.methodology} | ` +
    `riskAssess: ${skillAvg.riskAssess} | techDepth: ${skillAvg.techDepth} | ` +
    `communication: ${skillAvg.communication}`
  )
  lines.push(`  Weakest: ${weakestDimension(skillAvg)} — prioritize this in suggestions`)
  lines.push(`  Strongest: ${strongestDimension(skillAvg)}`)

  const practicedList = Object.entries(practicedMap)
    .map(([cat, count]) => `${cat}(${count})`)
    .join(", ")
  lines.push("")
  lines.push(`PRACTICED CATEGORIES: ${practicedList || "none"}`)

  if (neverPracticed.length > 0) {
    lines.push(`NEVER PRACTICED: ${neverPracticed.join(", ")} — consider suggesting these`)
  }

  lines.push("[END TRAINEE PROFILE]")

  return lines.join("\n")
}
