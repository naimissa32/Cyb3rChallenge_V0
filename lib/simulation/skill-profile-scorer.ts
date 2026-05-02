/**
 * Skill Profile Scorer
 *
 * Computes the 5-dimension SkillProfile from a completed simulation session.
 *
 * Design principles:
 *   - Simple enough to ship in V1 without calibration data
 *   - Discriminating: junior ≠ SSR ≠ senior outputs (validated via synthetic-personas)
 *   - Extensible: inputs are structured for IRT analysis in V2 once we have 200+ sessions
 *   - Counterfactual: each premature action produces an "if you hadn't done X" insight
 *
 * Formula overview:
 *   Speed         — decision time (ms), penalizes impulsive wrong choices
 *   Methodology   — optimalSequence coverage + relative order + premature penalty
 *   RiskAssess    — T1/T2/T6 trap avoidance + assess-impact before contain-primary
 *   TechDepth     — artifact engagement + investigation completeness + hint independence
 *   Communication — status checks + artifact review before major decisions
 */

import type {
  ActionId,
  ActionExecutionLog,
  TrapArchetype,
} from "@/types/simulation"
import type { ScenarioRubric, ValidIRSequence } from "@/types/simulation"

// ─── Input / Output types ─────────────────────────────────────────────────────

export interface ScorerInput {
  actionLog:          ActionExecutionLog[]
  actualSequence:     ActionId[]           // ordered list of executed ActionIds
  optimalSequence:    ActionId[]           // ideal order from scenario
  rubric:             ScenarioRubric | null
  artifactsViewedIds: string[]             // which artifacts the user opened
  totalArtifactCount: number               // total artifacts in scenario
  hintCount:          number               // how many hints the user requested
}

export interface ScoredProfile {
  speed:         number  // 0-100
  methodology:   number  // 0-100
  riskAssess:    number  // 0-100
  techDepth:     number  // 0-100
  communication: number  // 0-100
}

export interface CounterfactualInsight {
  actionId:          ActionId
  trapArchetype:     TrapArchetype
  methodologyImpact: number   // methodology points lost by this mistake
  riskAssessImpact:  number   // riskAssess points lost
  explanation:       string   // human-readable: why this was wrong and what the cost was
}

export interface ScorerResult {
  profile:         ScoredProfile
  counterfactuals: CounterfactualInsight[]  // sorted by impact, shown in debrief
  /** Raw intermediates — for synthetic persona calibration and future IRT analysis. */
  debug: {
    prematureCount:   number
    trapsFell:        Array<TrapArchetype | null>
    optimalCoverage:  number  // 0-1
    orderScore:       number  // 0-1
    artifactRate:     number  // 0-1
    statusChecks:     number
  }
}

// ─── Main entry point ─────────────────────────────────────────────────────────

/**
 * Compute the full SkillProfile from a completed session.
 * Call this in the sessions route after receiving the client's debriefData.
 */
export function computeSkillProfile(input: ScorerInput): ScorerResult {
  const { actionLog, actualSequence, optimalSequence, rubric, artifactsViewedIds, totalArtifactCount, hintCount } = input

  const prematureActions = actionLog.filter((a) => a.wasPremature)
  const prematureCount   = prematureActions.length

  // Intermediate metrics (also exposed for debug/calibration)
  const optimalCoverage = optimalSequence.length > 0
    ? actualSequence.filter((a) => optimalSequence.includes(a)).length / optimalSequence.length
    : 1

  const orderScore = computeOrderScore(actualSequence, optimalSequence)

  const artifactRate = totalArtifactCount > 0
    ? Math.min(artifactsViewedIds.length / totalArtifactCount, 1)
    : 0

  const statusChecks = actualSequence.filter((a) => a === "status").length

  const profile: ScoredProfile = {
    speed:         computeSpeed(actionLog),
    methodology:   computeMethodology(actualSequence, optimalSequence, rubric, prematureCount, orderScore, optimalCoverage),
    riskAssess:    computeRiskAssessment(actionLog, actualSequence),
    techDepth:     computeTechnicalDepth(artifactRate, actualSequence, hintCount),
    communication: computeCommunication(statusChecks, artifactRate, actualSequence),
  }

  const counterfactuals = computeCounterfactuals(input, profile)

  return {
    profile,
    counterfactuals,
    debug: {
      prematureCount,
      trapsFell:      prematureActions.map((a) => a.trapArchetype),
      optimalCoverage,
      orderScore,
      artifactRate,
      statusChecks,
    },
  }
}

// ─── Dimension 1: Speed ───────────────────────────────────────────────────────

/**
 * Speed rewards fast AND correct decisions.
 * Impulsive wrong decisions (< 5s + premature) are penalized to 25/100.
 * Deliberate decisions (5–30s) are ideal — shows knowledge, not panic.
 *
 * Lookup table (ms → base score):
 *   < 5 000   → 100  (expert decisiveness — unless premature)
 *   5–15 000  → 85   (deliberate, well-practiced)
 *   15–30 000 → 65   (normal analyst pace)
 *   30–60 000 → 40   (hesitant)
 *   ≥ 60 000  → 20   (paralyzed — real IR would have escalated)
 */
function computeSpeed(actionLog: ActionExecutionLog[]): number {
  const relevant = actionLog.filter((a) => a.actionId !== "status")
  if (relevant.length === 0) return 50

  const scores = relevant.map((action) => {
    const ms = action.responseTimeMs

    let base: number
    if (ms < 5_000)        base = 100
    else if (ms < 15_000)  base = 85
    else if (ms < 30_000)  base = 65
    else if (ms < 60_000)  base = 40
    else                   base = 20

    // Impulsivity penalty: fast + wrong = impulsive, not skilled
    if (action.wasPremature && ms < 5_000) return 25

    return base
  })

  return clamp(Math.round(mean(scores)))
}

// ─── Dimension 2: Methodology ─────────────────────────────────────────────────

/**
 * Methodology measures IR process adherence.
 *
 * Part A (60 pts): Coverage — what % of optimal actions were executed?
 * Part B (40 pts): Order   — what % of consecutive optimal pairs are in correct relative order?
 * Bonus  (10 pts): Valid   — if actual sequence matches any rubric validIRSequence ≥ 80%
 * Penalty (12 pts each): per premature action executed
 */
function computeMethodology(
  actualSequence:  ActionId[],
  optimalSequence: ActionId[],
  rubric:          ScenarioRubric | null,
  prematureCount:  number,
  orderScore:      number,
  optimalCoverage: number,
): number {
  const A = optimalCoverage * 60
  const B = orderScore * 40

  // Bonus: user followed an alternative valid IR sequence from the rubric
  let validSequenceBonus = 0
  if (rubric && rubric.validIRSequences.length > 0) {
    const bestMatchRate = Math.max(
      ...rubric.validIRSequences.map((seq: ValidIRSequence) => {
        const matched = actualSequence.filter((a) => seq.actionIds.includes(a)).length
        return seq.actionIds.length > 0 ? matched / seq.actionIds.length : 0
      })
    )
    if (bestMatchRate >= 0.8) validSequenceBonus = 10
  }

  const penalty = prematureCount * 12
  return clamp(Math.round(A + B + validSequenceBonus - penalty))
}

/** Fraction of consecutive optimalSequence pairs that appear in correct relative order in actualSequence. */
function computeOrderScore(actualSequence: ActionId[], optimalSequence: ActionId[]): number {
  if (optimalSequence.length < 2) return 1

  let correctPairs = 0
  let totalPairs   = 0

  for (let i = 0; i < optimalSequence.length - 1; i++) {
    const a = optimalSequence[i]!
    const b = optimalSequence[i + 1]!
    const idxA = actualSequence.indexOf(a)
    const idxB = actualSequence.indexOf(b)

    if (idxA !== -1 && idxB !== -1) {
      totalPairs++
      if (idxA < idxB) correctPairs++
    }
  }

  return totalPairs === 0 ? 0.5 : correctPairs / totalPairs
}

// ─── Dimension 3: Risk Assessment ─────────────────────────────────────────────

/**
 * Risk Assessment measures whether the user correctly evaluated scope and impact.
 *
 * Part A (60 pts): Avoidance of T1/T2/T6 traps (urgency, scope blindspot, partial closure)
 * Part B (40 pts): assess-impact executed BEFORE contain-primary
 *
 * T1 = Urgency Override (contain before investigating)
 * T2 = Scope Blindspot  (partial containment)
 * T6 = Partial Closure  (incomplete documentation)
 */
function computeRiskAssessment(actionLog: ActionExecutionLog[], actualSequence: ActionId[]): number {
  const riskTrapTypes: TrapArchetype[] = ["T1", "T2", "T6"]

  const riskTrapPoints = actionLog.filter(
    (a) => a.trapArchetype !== null && riskTrapTypes.includes(a.trapArchetype)
  )

  const riskTrapsAvoided = riskTrapPoints.filter((a) => !a.wasPremature).length
  const riskTrapsTotal   = riskTrapPoints.length
  const trapResilience   = riskTrapsTotal === 0 ? 1.0 : riskTrapsAvoided / riskTrapsTotal
  const A = trapResilience * 60

  // Did the user assess impact before containing?
  const assessIdx  = actualSequence.indexOf("assess-impact")
  const containIdx = actualSequence.indexOf("contain-primary")

  let B: number
  if (assessIdx === -1 && containIdx === -1) B = 20  // neither — neutral
  else if (assessIdx === -1)                 B = 0   // contained without assessing
  else if (containIdx === -1)                B = 40  // assessed, no containment yet (incomplete)
  else if (assessIdx < containIdx)           B = 40  // ✓ assessed before containing
  else                                       B = 0   // ✗ contained before assessing

  return clamp(Math.round(A + B))
}

// ─── Dimension 4: Technical Depth ─────────────────────────────────────────────

/**
 * Technical Depth measures engagement with technical evidence and independence.
 *
 * Part A (35 pts): Artifact engagement rate (viewed / unlocked)
 * Part B (40 pts): Investigation completeness (collect-evidence, analyze-indicators, map-attack)
 * Part C (25 pts): Hint independence (each hint = -8 pts)
 */
function computeTechnicalDepth(
  artifactRate:    number,
  actualSequence:  ActionId[],
  hintCount:       number,
): number {
  const A = artifactRate * 35

  const investigationActions: ActionId[] = ["collect-evidence", "analyze-indicators", "map-attack"]
  const executed = actualSequence.filter((a) => investigationActions.includes(a)).length
  const B = (executed / investigationActions.length) * 40

  const C = Math.max(0, 25 - hintCount * 8)

  return clamp(Math.round(A + B + C))
}

// ─── Dimension 5: Communication ───────────────────────────────────────────────

/**
 * Communication measures proactive context-gathering and team awareness.
 *
 * Part A (50 pts): Status checks — used "status" action 1-2 times (team pulse)
 * Part B (50 pts): Pre-containment artifact review — read evidence before acting
 *
 * In V2 with multiplayer, this will measure team reports and escalation quality.
 * In V1 terminal-only, it proxies team communication via status checks and artifact review.
 */
function computeCommunication(
  statusChecks:   number,
  artifactRate:   number,
  actualSequence: ActionId[],
): number {
  // A: status checks (expected: 1-2 in a complete session)
  const A = Math.min(statusChecks / 2, 1) * 50

  // B: did the user review any artifact before making containment decisions?
  const containIdx = actualSequence.indexOf("contain-primary")
  let B: number
  if (containIdx === -1)    B = 25                    // no containment yet — neutral
  else if (artifactRate > 0) B = 50                   // viewed artifacts (approx: before containment)
  else                       B = 0                    // acted without reading any artifact

  return clamp(Math.round(A + B))
}

// ─── Counterfactual Analysis (for Debrief) ────────────────────────────────────

/**
 * For each premature action with a trap archetype, compute how the profile would
 * differ if the user had NOT made that mistake. This powers the debrief display:
 * "If you had executed collect-evidence before contain-primary: Methodology 42 → 68 (+26)"
 */
function computeCounterfactuals(input: ScorerInput, actualProfile: ScoredProfile): CounterfactualInsight[] {
  const { actionLog, actualSequence, optimalSequence, rubric, artifactsViewedIds, totalArtifactCount, hintCount } = input

  const insights: CounterfactualInsight[] = []

  for (const action of actionLog) {
    if (!action.wasPremature || !action.trapArchetype) continue

    // Simulate session WITHOUT this premature action
    const hypotheticalLog = actionLog.map((a) =>
      a.actionId === action.actionId
        ? { ...a, wasPremature: false, penaltyApplied: 0 }
        : a
    )
    const hypotheticalSeq = actualSequence.filter((a) => a !== action.actionId)

    const hypotheticalPrematureCount = hypotheticalLog.filter((a) => a.wasPremature).length
    const hypotheticalCoverage = optimalSequence.length > 0
      ? hypotheticalSeq.filter((a) => optimalSequence.includes(a)).length / optimalSequence.length
      : 1
    const hypotheticalOrderScore = computeOrderScore(hypotheticalSeq, optimalSequence)

    const hypotheticalProfile: ScoredProfile = {
      speed:         computeSpeed(hypotheticalLog),
      methodology:   computeMethodology(hypotheticalSeq, optimalSequence, rubric, hypotheticalPrematureCount, hypotheticalOrderScore, hypotheticalCoverage),
      riskAssess:    computeRiskAssessment(hypotheticalLog, hypotheticalSeq),
      techDepth:     computeTechnicalDepth(
                       totalArtifactCount > 0 ? Math.min(artifactsViewedIds.length / totalArtifactCount, 1) : 0,
                       hypotheticalSeq,
                       hintCount,
                     ),
      communication: computeCommunication(
                       hypotheticalSeq.filter((a) => a === "status").length,
                       totalArtifactCount > 0 ? Math.min(artifactsViewedIds.length / totalArtifactCount, 1) : 0,
                       hypotheticalSeq,
                     ),
    }

    const methodologyImpact = hypotheticalProfile.methodology - actualProfile.methodology
    const riskAssessImpact  = hypotheticalProfile.riskAssess  - actualProfile.riskAssess

    if (methodologyImpact > 0 || riskAssessImpact > 0) {
      insights.push({
        actionId:          action.actionId,
        trapArchetype:     action.trapArchetype,
        methodologyImpact: Math.round(methodologyImpact),
        riskAssessImpact:  Math.round(riskAssessImpact),
        explanation:       buildTrapExplanation(action.trapArchetype, action.actionId),
      })
    }
  }

  // Sort by total impact descending — most damaging mistake first
  return insights.sort(
    (a, b) => (b.methodologyImpact + b.riskAssessImpact) - (a.methodologyImpact + a.riskAssessImpact)
  )
}

function buildTrapExplanation(archetype: TrapArchetype, actionId: ActionId): string {
  const explanations: Record<TrapArchetype, string> = {
    T1: `Ejecutaste "${actionId}" antes de completar la investigación (Urgency Override). En IR real, contener sin evidencia destruye artefactos forenses y puede dejar vectores secundarios abiertos.`,
    T2: `Ejecutaste "${actionId}" sin mapear el scope completo del ataque (Scope Blindspot). El atacante puede tener acceso lateral que no fue contenido.`,
    T3: `Ejecutaste "${actionId}" antes de recolectar evidencia (Evidence Destroyer). La remediación prematura sobreescribe logs críticos para la investigación forense.`,
    T4: `Ejecutaste "${actionId}" antes de confirmar la eradicación completa (False Recovery). El vector raíz puede seguir activo y generar reinfección.`,
    T5: `Seguiste investigando cuando la ventana de contención se estaba cerrando (Analysis Paralysis). En incidentes activos, el tiempo de contención es crítico.`,
    T6: `Cerraste el incidente sin documentar completamente el root cause (Partial Closure). Esto impide el aprendizaje post-incidente y el cumplimiento regulatorio.`,
  }
  return explanations[archetype]
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, value))
}

function mean(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((a, b) => a + b, 0) / values.length
}
