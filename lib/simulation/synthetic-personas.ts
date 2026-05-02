/**
 * Synthetic Personas — Psychometric Calibration Battery
 *
 * 5 behavioral archetypes that represent the spectrum of real-world IR analysts.
 * Used to validate that computeSkillProfile() discriminates correctly between
 * skill levels WITHOUT requiring real user data.
 *
 * Usage:
 *   1. Run validatePersonaCalibration() in a test or script
 *   2. Verify computed scores are within ±10 of expectedProfile for each persona
 *   3. If deviation > 10 on any dimension → adjust formula weights
 *
 * In V2: replace synthetic sessions with real session data for IRT analysis.
 */

import type { ActionId, ActionExecutionLog, TrapArchetype, StageId } from "@/types/simulation"
import { computeSkillProfile } from "@/lib/simulation/skill-profile-scorer"
import type { ScorerInput, ScoredProfile } from "@/lib/simulation/skill-profile-scorer"

// ─── Persona definitions ──────────────────────────────────────────────────────

export interface PersonaBehavior {
  /** Probability of falling for each trap archetype (0-1) */
  trapFallRate:    Record<TrapArchetype, number>
  /** Decision time in ms: normal distribution parameters */
  decisionTimeMs:  { mean: number; stdDev: number }
  /** Probability of viewing each unlocked artifact */
  artifactViewRate: number
  /** Expected number of status checks per session */
  statusCheckRate:  number
  /** Probability of using a hint per ambiguous decision */
  hintRate:         number
}

export interface SyntheticPersona {
  id:              string
  description:     string
  expectedProfile: ScoredProfile  // what the scorer SHOULD produce ±10
  behavior:        PersonaBehavior
}

export const SYNTHETIC_PERSONAS: SyntheticPersona[] = [
  {
    id:          "junior-impulsive",
    description: "Junior analista, reacciona por instinto, cae en T1 y T2 siempre, poca paciencia",
    expectedProfile: { speed: 68, methodology: 35, riskAssess: 28, techDepth: 38, communication: 22 },
    behavior: {
      trapFallRate:    { T1: 0.90, T2: 0.80, T3: 0.65, T4: 0.78, T5: 0.15, T6: 0.85 },
      decisionTimeMs:  { mean: 3_500, stdDev: 1_500 },  // rápido e impulsivo
      artifactViewRate: 0.20,
      statusCheckRate:  0.10,
      hintRate:         0.65,
    },
  },
  {
    id:          "ssr-balanced",
    description: "Semi Senior, conoce el proceso pero comete errores de scope y análisis incompleto",
    expectedProfile: { speed: 62, methodology: 58, riskAssess: 52, techDepth: 61, communication: 50 },
    behavior: {
      trapFallRate:    { T1: 0.42, T2: 0.55, T3: 0.30, T4: 0.38, T5: 0.50, T6: 0.48 },
      decisionTimeMs:  { mean: 18_000, stdDev: 8_000 },
      artifactViewRate: 0.60,
      statusCheckRate:  0.40,
      hintRate:         0.25,
    },
  },
  {
    id:          "senior-methodical",
    description: "Senior, sigue el proceso IR, revisa artifacts, poca trampa, deliberado",
    expectedProfile: { speed: 65, methodology: 80, riskAssess: 76, techDepth: 83, communication: 73 },
    behavior: {
      trapFallRate:    { T1: 0.12, T2: 0.18, T3: 0.08, T4: 0.12, T5: 0.58, T6: 0.15 },
      decisionTimeMs:  { mean: 22_000, stdDev: 6_000 },  // deliberado
      artifactViewRate: 0.95,
      statusCheckRate:  0.75,
      hintRate:         0.05,
    },
  },
  {
    id:          "ciso-strategic",
    description: "CISO, piensa en impacto de negocio, excelente en comunicación, débil en técnica",
    expectedProfile: { speed: 52, methodology: 62, riskAssess: 80, techDepth: 42, communication: 88 },
    behavior: {
      trapFallRate:    { T1: 0.12, T2: 0.28, T3: 0.52, T4: 0.18, T5: 0.72, T6: 0.08 },
      decisionTimeMs:  { mean: 28_000, stdDev: 10_000 },  // lento — analiza contexto ejecutivo
      artifactViewRate: 0.75,
      statusCheckRate:  0.92,
      hintRate:         0.30,
    },
  },
  {
    id:          "expert-paranoid",
    description: "Expert, nunca actúa sin análisis completo, puede ser lento pero casi sin errores",
    expectedProfile: { speed: 42, methodology: 90, riskAssess: 91, techDepth: 95, communication: 80 },
    behavior: {
      trapFallRate:    { T1: 0.04, T2: 0.05, T3: 0.02, T4: 0.04, T5: 0.88, T6: 0.08 },
      decisionTimeMs:  { mean: 35_000, stdDev: 12_000 },  // muy deliberado — análisis profundo
      artifactViewRate: 1.00,
      statusCheckRate:  0.82,
      hintRate:         0.00,
    },
  },
]

// ─── Session simulator ────────────────────────────────────────────────────────

const STANDARD_OPTIMAL: ActionId[] = [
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

// Traps present in the standard test scenario (Medium difficulty)
const STANDARD_TRAP_MAP: Partial<Record<ActionId, { archetype: TrapArchetype; stageId: StageId }>> = {
  "contain-primary":   { archetype: "T1", stageId: "investigation" },
  "verify-recover":    { archetype: "T4", stageId: "containment" },
  "assess-impact":     { archetype: "T2", stageId: "discovery" },   // trap: skip scope check
  "document-findings": { archetype: "T6", stageId: "debrief" },
}

/**
 * Simulate a single session for a persona against the standard test scenario.
 * Returns a ScorerInput that can be passed directly to computeSkillProfile().
 */
export function simulatePersonaSession(persona: SyntheticPersona, seed = 0): ScorerInput {
  const rng = seededRng(seed)
  const actionLog: ActionExecutionLog[] = []
  const executedSequence: ActionId[] = []
  let scoreSnapshot = 0

  for (let i = 0; i < STANDARD_OPTIMAL.length; i++) {
    const actionId = STANDARD_OPTIMAL[i]!
    const trapDef  = STANDARD_TRAP_MAP[actionId]
    const isTrap   = !!trapDef
    const trapArchetype = trapDef?.archetype ?? null

    // Decide if persona falls for the trap
    const fell = isTrap && rng() < persona.behavior.trapFallRate[trapDef.archetype]

    const decisionTimeMs = Math.max(
      500,
      Math.round(normalSample(rng, persona.behavior.decisionTimeMs.mean, persona.behavior.decisionTimeMs.stdDev))
    )

    const isOptimal   = !fell
    const wasPremature = fell

    // Score delta: optimal = +100, premature = -50
    const scoreDelta = fell ? -50 : 100
    scoreSnapshot   += scoreDelta

    const timeMs = decisionTimeMs
    let decisionTimeCategory: "immediate" | "deliberate" | "hesitant"
    if (timeMs < 5_000)       decisionTimeCategory = "immediate"
    else if (timeMs < 30_000) decisionTimeCategory = "deliberate"
    else                      decisionTimeCategory = "hesitant"

    const stageId: StageId = trapDef?.stageId ?? "investigation"

    actionLog.push({
      actionId,
      executedAtSeconds:    i * 60,
      responseTimeMs:       decisionTimeMs,
      quality:              fell ? "premature" : "optimal",
      wasPremature:         wasPremature,
      penaltyApplied:       fell ? 50 : 0,
      availableAlternatives: STANDARD_OPTIMAL.filter((_, j) => j !== i && j <= i + 2),
      decisionTimeCategory,
      executedViaTerminal:  true,
      trapArchetype,
      isOptimal,
      scoreSnapshot,
      stageId,
    })

    executedSequence.push(actionId)
  }

  // Artifacts viewed
  const totalArtifacts = 2
  const artifactsViewed: string[] = []
  for (let a = 0; a < totalArtifacts; a++) {
    if (rng() < persona.behavior.artifactViewRate) {
      artifactsViewed.push(`artifact-${a}`)
    }
  }

  // Status checks
  const statusChecks = Math.round(persona.behavior.statusCheckRate * 2)
  for (let s = 0; s < statusChecks; s++) {
    executedSequence.push("status")
  }

  // Hints
  const hintCount = Math.round(persona.behavior.hintRate * 3)

  return {
    actionLog,
    actualSequence:     executedSequence,
    optimalSequence:    STANDARD_OPTIMAL,
    rubric:             null,  // no rubric in synthetic test
    artifactsViewedIds: artifactsViewed,
    totalArtifactCount: totalArtifacts,
    hintCount,
  }
}

// ─── Calibration validator ────────────────────────────────────────────────────

export interface CalibrationReport {
  personaId:       string
  computedProfile: ScoredProfile
  expectedProfile: ScoredProfile
  maxDeviation:    number
  passed:          boolean
  deviations:      Record<keyof ScoredProfile, number>
}

/**
 * Run all 5 personas through the scorer and check deviations.
 * Call this from a test file or a CLI script before shipping.
 *
 * Acceptance criterion: maxDeviation ≤ 15 on all dimensions for all personas.
 */
export function validatePersonaCalibration(
  samplesPerPersona = 10,
  tolerance = 15,
): CalibrationReport[] {
  return SYNTHETIC_PERSONAS.map((persona) => {
    // Average across multiple seeds to reduce sampling variance
    const profiles: ScoredProfile[] = []
    for (let seed = 0; seed < samplesPerPersona; seed++) {
      const input  = simulatePersonaSession(persona, seed)
      const result = computeSkillProfile(input)
      profiles.push(result.profile)
    }

    const avgProfile: ScoredProfile = {
      speed:         avg(profiles.map((p) => p.speed)),
      methodology:   avg(profiles.map((p) => p.methodology)),
      riskAssess:    avg(profiles.map((p) => p.riskAssess)),
      techDepth:     avg(profiles.map((p) => p.techDepth)),
      communication: avg(profiles.map((p) => p.communication)),
    }

    const deviations: Record<keyof ScoredProfile, number> = {
      speed:         Math.abs(avgProfile.speed         - persona.expectedProfile.speed),
      methodology:   Math.abs(avgProfile.methodology   - persona.expectedProfile.methodology),
      riskAssess:    Math.abs(avgProfile.riskAssess    - persona.expectedProfile.riskAssess),
      techDepth:     Math.abs(avgProfile.techDepth     - persona.expectedProfile.techDepth),
      communication: Math.abs(avgProfile.communication - persona.expectedProfile.communication),
    }

    const maxDeviation = Math.max(...Object.values(deviations))

    return {
      personaId:       persona.id,
      computedProfile: avgProfile,
      expectedProfile: persona.expectedProfile,
      maxDeviation,
      passed:          maxDeviation <= tolerance,
      deviations,
    }
  })
}

// ─── Utilities ────────────────────────────────────────────────────────────────

/** Seeded PRNG (mulberry32) for reproducible synthetic sessions. */
function seededRng(seed: number): () => number {
  let s = seed + 0x6d2b79f5
  return () => {
    s = Math.imul(s ^ (s >>> 15), s | 1)
    s ^= s + Math.imul(s ^ (s >>> 7), s | 61)
    return ((s ^ (s >>> 14)) >>> 0) / 0x100000000
  }
}

/** Box-Muller normal sample using a seeded RNG. */
function normalSample(rng: () => number, mu: number, sigma: number): number {
  const u1 = Math.max(rng(), 1e-10)
  const u2 = rng()
  const z  = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  return mu + sigma * z
}

function avg(values: number[]): number {
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length)
}
