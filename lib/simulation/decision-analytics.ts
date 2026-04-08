/**
 * Decision Analytics Service
 *
 * Aggregates decision patterns from stored simulation sessions.
 * Powers the data flywheel: more sessions → better difficulty calibration.
 *
 * All data is derived from the existing actionLog JSON in SimulationSession.
 * No additional DB tables needed — pure read-time aggregation.
 */

import { prisma } from "@/lib/db/client"
import type { ActionExecutionLog, ActionId } from "@/types/simulation"

// ─── Types ───────────────────────────────────────────────────────────────────

/** Per-action decision distribution for a scenario */
export interface ActionDecisionStats {
  actionId: string
  totalExecutions: number
  prematureRate: number       // 0-1: how often this action is executed prematurely
  avgResponseTimeMs: number   // average time to decide on this action
  terminalRate: number        // 0-1: how often executed via terminal vs panel
  positionVariance: number    // std dev of execution order position (high = inconsistent)
}

/** Scenario-level analytics */
export interface ScenarioAnalytics {
  scenarioId: string
  totalSessions: number
  avgScore: number
  avgTimeSec: number
  completionRate: number        // sessions with outcome "success"
  /** Per-action stats */
  actionStats: ActionDecisionStats[]
  /** Most commonly premature actions (top 3) */
  commonMistakes: string[]
  /** Suggested difficulty adjustment based on completion rate */
  difficultySignal: "too-easy" | "balanced" | "too-hard"
}

// ─── Main Function ───────────────────────────────────────────────────────────

/**
 * Compute decision analytics for a scenario.
 * Returns aggregated patterns from all sessions in that scenario+difficulty bucket.
 *
 * @param scenarioId - Database ID of the scenario
 * @param difficulty - Filter by difficulty level
 * @returns ScenarioAnalytics or null if insufficient data
 */
export async function computeScenarioAnalytics(
  scenarioId: string,
  difficulty?: string
): Promise<ScenarioAnalytics | null> {
  const MIN_SESSIONS = 5

  const where: Record<string, unknown> = { scenarioId }
  if (difficulty) where.difficulty = difficulty

  const sessions = await prisma.simulationSession.findMany({
    where,
    select: {
      score: true,
      maxScore: true,
      timeSec: true,
      outcome: true,
      actionLog: true,
    },
    orderBy: { createdAt: "desc" },
    take: 200, // Cap at 200 most recent sessions for performance
  })

  if (sessions.length < MIN_SESSIONS) return null

  // Parse action logs from JSON strings
  const parsedSessions = sessions.map((s) => ({
    score: s.score,
    maxScore: s.maxScore,
    timeSec: s.timeSec,
    outcome: s.outcome,
    actionLog: safeParseActionLog(s.actionLog),
  }))

  const totalSessions = parsedSessions.length
  const avgScore = parsedSessions.reduce((sum, s) => sum + s.score, 0) / totalSessions
  const avgTimeSec = parsedSessions.reduce((sum, s) => sum + s.timeSec, 0) / totalSessions
  const successCount = parsedSessions.filter((s) => s.outcome === "success").length
  const completionRate = successCount / totalSessions

  // Aggregate per-action stats
  const actionStatsMap = new Map<string, {
    executions: number
    prematureCount: number
    responseTimes: number[]
    terminalCount: number
    positions: number[]
  }>()

  for (const session of parsedSessions) {
    for (let i = 0; i < session.actionLog.length; i++) {
      const entry = session.actionLog[i]!
      if (!entry.actionId || entry.actionId === "status") continue

      let stats = actionStatsMap.get(entry.actionId)
      if (!stats) {
        stats = { executions: 0, prematureCount: 0, responseTimes: [], terminalCount: 0, positions: [] }
        actionStatsMap.set(entry.actionId, stats)
      }

      stats.executions++
      if (entry.wasPremature) stats.prematureCount++
      stats.responseTimes.push(entry.responseTimeMs)
      if (entry.executedViaTerminal) stats.terminalCount++
      stats.positions.push(i)
    }
  }

  const actionStats: ActionDecisionStats[] = []
  for (const [actionId, stats] of actionStatsMap) {
    const avgResponseTimeMs = stats.responseTimes.length > 0
      ? stats.responseTimes.reduce((a, b) => a + b, 0) / stats.responseTimes.length
      : 0

    const mean = stats.positions.reduce((a, b) => a + b, 0) / stats.positions.length
    const variance = stats.positions.reduce((sum, p) => sum + (p - mean) ** 2, 0) / stats.positions.length
    const positionVariance = Math.sqrt(variance)

    actionStats.push({
      actionId,
      totalExecutions: stats.executions,
      prematureRate: stats.prematureCount / stats.executions,
      avgResponseTimeMs,
      terminalRate: stats.terminalCount / stats.executions,
      positionVariance,
    })
  }

  // Sort by premature rate desc to find common mistakes
  const sortedByPremature = [...actionStats]
    .filter((a) => a.prematureRate > 0.2 && a.totalExecutions >= 3)
    .sort((a, b) => b.prematureRate - a.prematureRate)
  const commonMistakes = sortedByPremature.slice(0, 3).map((a) => a.actionId)

  // Difficulty signal based on completion rate
  let difficultySignal: ScenarioAnalytics["difficultySignal"] = "balanced"
  if (completionRate > 0.85) difficultySignal = "too-easy"
  else if (completionRate < 0.35) difficultySignal = "too-hard"

  return {
    scenarioId,
    totalSessions,
    avgScore,
    avgTimeSec,
    completionRate,
    actionStats,
    commonMistakes,
    difficultySignal,
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function safeParseActionLog(json: string): ActionExecutionLog[] {
  try {
    const parsed = JSON.parse(json) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed as ActionExecutionLog[]
  } catch {
    return []
  }
}

/**
 * Get aggregated difficulty signals across all scenarios.
 * Useful for platform-level analytics and auto-calibration.
 */
export async function getDifficultySignals(): Promise<{
  totalScenarios: number
  tooEasy: number
  balanced: number
  tooHard: number
}> {
  const scenarios = await prisma.simulationScenario.findMany({
    where: { status: { not: "archived" }, playCount: { gte: 5 } },
    select: { id: true, difficulty: true },
  })

  let tooEasy = 0
  let balanced = 0
  let tooHard = 0

  for (const s of scenarios) {
    const analytics = await computeScenarioAnalytics(s.id, s.difficulty)
    if (!analytics) continue
    if (analytics.difficultySignal === "too-easy") tooEasy++
    else if (analytics.difficultySignal === "too-hard") tooHard++
    else balanced++
  }

  return { totalScenarios: scenarios.length, tooEasy, balanced, tooHard }
}
