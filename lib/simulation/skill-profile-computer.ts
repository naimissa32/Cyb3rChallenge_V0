/**
 * Skill Profile Computer (server-side)
 *
 * Computes the SkillProfile from raw ActionExecutionLog data.
 * Runs server-side to prevent client manipulation.
 *
 * The first 5 dimensions are heuristic-based (same logic as the
 * client-side buildDebriefData in simulation-store.ts).
 * The `correctness` and `pressureResilience` dimensions require a
 * ScenarioRubric and are only computed when one is available.
 */

import type {
  ActionExecutionLog,
  SkillProfile,
  ScenarioRubric,
  TerminalCommandLog,
  ActionId,
} from "@/types/simulation"

// ─── Input / Output ───────────────────────────────────────────────────────────

export interface ComputeSkillProfileInput {
  actionLog: ActionExecutionLog[]
  terminalCommandLog: TerminalCommandLog[]
  terminalCommandCount: number
  artifactsViewedCount: number
  totalArtifacts: number
  rubric?: ScenarioRubric
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_EXPECTED_MS = 30_000 // 30s — baseline for speed scoring

const DEFAULT_OPTIMAL_SEQUENCE: ActionId[] = [
  "assess-alert",
  "collect-evidence",
  "analyze-indicators",
  "map-attack",
  "assess-impact",
  "contain-primary",
  "contain-secondary",
  "eradicate-root",
  "verify-recover",
  "document-findings",
]

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Compute SkillProfile server-side.
 * If rubric is provided, also computes correctness + pressureResilience.
 */
export function computeSkillProfile(input: ComputeSkillProfileInput): SkillProfile {
  const { actionLog, terminalCommandLog, terminalCommandCount, artifactsViewedCount, totalArtifacts, rubric } = input

  const speed = computeSpeed(actionLog)
  const methodology = computeMethodology(actionLog)
  const riskAssessment = computeRiskAssessment(actionLog)
  const technicalDepth = computeTechnicalDepth(actionLog, terminalCommandLog, terminalCommandCount)
  const communication = computeCommunication(terminalCommandLog, artifactsViewedCount, totalArtifacts)

  const profile: SkillProfile = {
    speed: Math.round(speed),
    methodology: Math.round(methodology),
    riskAssessment: Math.round(riskAssessment),
    technicalDepth: Math.round(technicalDepth),
    communication: Math.round(communication),
  }

  // Rubric-anchored dimensions (only when rubric is available)
  if (rubric) {
    profile.correctness = Math.round(computeCorrectness(actionLog, rubric))
    profile.pressureResilience = Math.round(computePressureResilience(actionLog, rubric))
  }

  return profile
}

// ─── Dimension calculators ────────────────────────────────────────────────────

function computeSpeed(log: ActionExecutionLog[]): number {
  if (log.length === 0) return 50
  const avg = log.reduce((sum, e) => sum + e.responseTimeMs, 0) / log.length
  return clamp(100 - (avg / MAX_EXPECTED_MS) * 100, 0, 100)
}

function computeMethodology(log: ActionExecutionLog[]): number {
  if (log.length === 0) return 50
  const good = log.filter((e) => e.quality !== "premature").length
  return clamp((good / log.length) * 100, 0, 100)
}

function computeRiskAssessment(log: ActionExecutionLog[]): number {
  if (log.length === 0) return 50
  const premature = log.filter((e) => e.wasPremature).length
  return clamp(100 - (premature / log.length) * 100, 0, 100)
}

function computeTechnicalDepth(
  log: ActionExecutionLog[],
  cmdLog: TerminalCommandLog[],
  terminalCommandCount: number
): number {
  // Signal 1 (40pts): Terminal preference
  const terminalActions = log.filter((e) => e.executedViaTerminal).length
  const terminalPreference = log.length > 0 ? (terminalActions / log.length) * 40 : 0

  // Signal 2 (30pts): Command diversity
  const exploratory = cmdLog.filter((c) => c.type === "exploratory").length
  const status = cmdLog.filter((c) => c.type === "status").length
  const help = cmdLog.filter((c) => c.type === "help").length
  const diversity =
    Math.min(exploratory / 5, 1) * 15 +
    Math.min(status / 3, 1) * 10 +
    Math.min(help, 1) * 5

  // Signal 3 (30pts): Volume ratio
  const volume = Math.min(terminalCommandCount / Math.max(log.length * 1.5, 1), 1) * 30

  return clamp(terminalPreference + diversity + volume, 0, 100)
}

function computeCommunication(
  cmdLog: TerminalCommandLog[],
  artifactsViewedCount: number,
  totalArtifacts: number
): number {
  const artifactCoverage = artifactsViewedCount / Math.max(totalArtifacts, 1)
  const statusCount = cmdLog.filter((c) => c.type === "status").length
  return clamp((artifactCoverage * 70) + (Math.min(statusCount, 3) * 10), 0, 100)
}

/**
 * Correctness: was each decision valid for THIS specific attack?
 * Uses rubric.attackSpecificTraps — if user hit a trap, they lose points.
 * Falls back to methodology if no traps defined.
 */
function computeCorrectness(
  log: ActionExecutionLog[],
  rubric: ScenarioRubric
): number {
  if (rubric.attackSpecificTraps.length === 0) {
    // No traps defined → use methodology as proxy
    return computeMethodology(log)
  }

  const executedActionIds = new Set(log.map((e) => e.actionId))
  const trapIds = rubric.attackSpecificTraps.map((t) => t.wrongActionId)
  const trapsHit = trapIds.filter((id) => executedActionIds.has(id)).length
  const trapPenalty = trapsHit / rubric.attackSpecificTraps.length

  // Start at 100, deduct 25pts per trap hit (max 4 traps = 0)
  return clamp(100 - trapPenalty * 100, 0, 100)
}

/**
 * Pressure Resilience: did the user maintain good methodology
 * before AND after the attacker escalated?
 *
 * Split the log into pre-event and post-event actions,
 * then compare decision quality in each window.
 */
function computePressureResilience(
  log: ActionExecutionLog[],
  rubric: ScenarioRubric
): number {
  const preEventIds = new Set(rubric.preEventActions)
  const postEventIds = new Set(rubric.postEventActions)

  const preLog = log.filter((e) => preEventIds.has(e.actionId))
  const postLog = log.filter((e) => postEventIds.has(e.actionId))

  if (preLog.length === 0 || postLog.length === 0) {
    // Can't measure resilience without both windows — use methodology
    return computeMethodology(log)
  }

  const preGood = preLog.filter((e) => e.quality !== "premature").length / preLog.length
  const postGood = postLog.filter((e) => e.quality !== "premature").length / postLog.length

  // If user degraded significantly under pressure, score drops
  const degradation = Math.max(0, preGood - postGood)
  const resilienceScore = clamp((postGood * 100) - (degradation * 50), 0, 100)

  return resilienceScore
}

/**
 * Get the optimal sequence from rubric (first valid IR sequence),
 * falling back to the scenario's optimalSequence or the default chain.
 */
export function getOptimalSequence(
  scenarioOptimalSequence?: ActionId[],
  rubric?: ScenarioRubric
): ActionId[] {
  if (rubric?.validIRSequences[0]) {
    return rubric.validIRSequences[0].actionIds
  }
  return scenarioOptimalSequence ?? DEFAULT_OPTIMAL_SEQUENCE
}

// ─── Utility ──────────────────────────────────────────────────────────────────

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/**
 * Classify response time into DecisionTimeCategory.
 */
export function classifyDecisionTime(responseTimeMs: number): "immediate" | "deliberate" | "hesitant" {
  if (responseTimeMs < 5_000) return "immediate"
  if (responseTimeMs < 30_000) return "deliberate"
  return "hesitant"
}
