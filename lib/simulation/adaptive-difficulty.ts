/**
 * Adaptive Difficulty Engine
 *
 * Analyzes a user's SkillProfile history and generates prompt instructions
 * that target their weakest dimensions. This creates a personalized learning
 * path where each challenge focuses on what the user needs most.
 *
 * Used by the prompt builder to inject adaptive sections into the LLM prompt.
 */

import type { SkillProfile } from "@/types/simulation"

// ─── Types ───────────────────────────────────────────────────────────────────

export interface AdaptiveHints {
  /** Primary dimension to target (lowest score) */
  weakestDimension: SkillDimension
  /** Secondary dimension to reinforce */
  secondWeakest: SkillDimension
  /** Strongest dimension (keep challenging, don't regress) */
  strongestDimension: SkillDimension
  /** Prompt section to inject into scenario generation */
  promptSection: string
  /** Whether the user has enough history for adaptive logic */
  hasEnoughData: boolean
}

export type SkillDimension = keyof SkillProfile

interface DimensionConfig {
  label: string
  promptWhenWeak: string
  promptWhenStrong: string
}

// ─── Configuration ───────────────────────────────────────────────────────────

const MIN_SESSIONS_FOR_ADAPTIVE = 3

const DIMENSION_CONFIGS: Record<SkillDimension, DimensionConfig> = {
  correctness: {
    label: "Attack-Specific Correctness",
    promptWhenWeak: `ADAPTIVE FOCUS — CORRECTNESS: This user makes decisions that are generically valid but wrong for the specific attack vector. Design scenarios where:
- At least 2 actions would be correct in a generic incident but are WRONG for this specific attack type
- Terminal output contains attack-specific indicators that differentiate the correct response
- In actionFeedback, explain WHY this specific attack requires a different approach than the standard playbook`,
    promptWhenStrong: `NOTE: This user understands attack-specific responses well. Increase the specificity of the scenario — include CVE-specific behaviors and vendor-specific tooling that reward deep knowledge.`,
  },
  pressureResilience: {
    label: "Pressure Resilience",
    promptWhenWeak: `ADAPTIVE FOCUS — PRESSURE RESILIENCE: This user degrades under pressure. Design scenarios with:
- An attackerEvent that fires at the 40% mark (early, to maximize pressure window)
- The event should increase threat level AND add a chat message with urgency from multiple roles simultaneously
- After the event, ensure 3-4 critical actions are still available — the user must decide under pressure
- Track whether premature actions cluster AFTER the attacker event (common failure pattern)`,
    promptWhenStrong: `NOTE: This user stays composed under pressure. Add multiple staggered attackerEvents to test sustained resilience across the full session.`,
  },
  speed: {
    label: "Decision Speed",
    promptWhenWeak: `ADAPTIVE FOCUS — SPEED: This user is slow to decide. Design scenarios with TIME-SENSITIVE decision points:
- Include at least 2 moments where delayed action has visible consequences (e.g., attacker progresses to next stage)
- Make stage durations 15% shorter than normal
- Add chat messages with urgency cues ("We're running out of time", "The attacker is moving fast")
- In the optimalSequence, the first 3 actions should all be within the first stage — reward fast initial assessment`,
    promptWhenStrong: `NOTE: This user decides quickly. Ensure actions require careful analysis — don't reward impulsive decisions. Include at least one "trap" action that seems urgent but is premature.`,
  },
  methodology: {
    label: "Methodology Adherence",
    promptWhenWeak: `ADAPTIVE FOCUS — METHODOLOGY: This user tends to skip IR process steps. Design scenarios that PUNISH skipping:
- Create clear prerequisite chains: contain-primary MUST require map-attack first (unlocked only after mapping)
- Add chat messages from Security Lead explaining WHY the process order matters
- In actionFeedback, make prematureFeedback messages educational: explain the methodology principle being violated
- The optimalSequence should follow textbook IR methodology strictly — reward process adherence`,
    promptWhenStrong: `NOTE: This user follows methodology well. Add scenarios where the "textbook" approach needs adaptation — real-world exceptions to standard process.`,
  },
  riskAssessment: {
    label: "Risk Assessment",
    promptWhenWeak: `ADAPTIVE FOCUS — RISK ASSESSMENT: This user takes premature actions without evaluating risk. Design scenarios with TEMPTING but premature options:
- At each decision point, include one action that SEEMS urgent but is premature
- Make the premature option more dramatically worded (e.g., "contain-threat" vs the optimal "assess-scope")
- Penalties for premature actions should be -50 or higher (not just -20)
- Include a chat message from Security Lead: "Hold on — let's assess the full scope before we act"`,
    promptWhenStrong: `NOTE: This user assesses risk well. Make risk assessments more nuanced — include scenarios where fast action IS the correct choice despite appearing premature.`,
  },
  technicalDepth: {
    label: "Technical Depth",
    promptWhenWeak: `ADAPTIVE FOCUS — TECHNICAL DEPTH: This user doesn't explore technical details. Design scenarios that REWARD deep investigation:
- Make terminal output contain critical clues that aren't in the chat narrative
- Include artifacts (logs, policies) that contain information needed for correct decisions
- Add actions that require reading terminal output carefully before choosing next step
- In actionFeedback, reference specific technical indicators the user should have noticed`,
    promptWhenStrong: `NOTE: This user has strong technical depth. Include advanced technical artifacts — PCAP analysis, memory dumps, container escape chains — that reward expert-level inspection.`,
  },
  communication: {
    label: "Communication & Awareness",
    promptWhenWeak: `ADAPTIVE FOCUS — COMMUNICATION: This user doesn't check status or review artifacts. Design scenarios that REQUIRE situational awareness:
- Place critical information in artifacts that must be reviewed before certain actions unlock
- Make "status" command reveal information not available elsewhere (e.g., threat level changes, new indicators)
- Include chat messages that reference artifact contents — the user must have read them to understand the context
- Add at least 4 artifacts with distinct, scenario-relevant content`,
    promptWhenStrong: `NOTE: This user communicates well. Include scenarios with information overload — multiple artifacts, many chat messages — where the skill is filtering signal from noise.`,
  },
}

// ─── Core Functions ──────────────────────────────────────────────────────────

/**
 * Compute adaptive hints from a user's skill profile history.
 * Returns prompt instructions that target the user's weakest dimensions.
 *
 * @param profiles - Array of SkillProfiles from recent sessions (newest first)
 * @returns AdaptiveHints with prompt section to inject
 */
export function computeAdaptiveHints(profiles: SkillProfile[]): AdaptiveHints {
  if (profiles.length < MIN_SESSIONS_FOR_ADAPTIVE) {
    return {
      weakestDimension: "methodology",
      secondWeakest: "riskAssessment",
      strongestDimension: "speed",
      promptSection: "",
      hasEnoughData: false,
    }
  }

  // Compute weighted average (recent sessions weighted higher)
  const avgProfile = computeWeightedAverage(profiles)

  // Rank dimensions from weakest to strongest
  const ranked = rankDimensions(avgProfile)

  const weakest = ranked[0]!
  const secondWeakest = ranked[1]!
  const strongest = ranked[ranked.length - 1]!

  // Build prompt section
  const weakConfig = DIMENSION_CONFIGS[weakest.dimension]
  const secondConfig = DIMENSION_CONFIGS[secondWeakest.dimension]
  const strongConfig = DIMENSION_CONFIGS[strongest.dimension]

  const promptLines = [
    "## ADAPTIVE DIFFICULTY — Personalized for this user",
    "",
    `User's skill profile (last ${profiles.length} sessions):`,
    ...ranked.map((r) => `  ${DIMENSION_CONFIGS[r.dimension].label}: ${Math.round(r.score)}/100`),
    "",
    weakConfig.promptWhenWeak,
    "",
    `SECONDARY FOCUS — ${secondConfig.label.toUpperCase()}:`,
    secondConfig.promptWhenWeak.split("\n").slice(1, 3).join("\n"),
    "",
    strongConfig.promptWhenStrong,
  ]

  return {
    weakestDimension: weakest.dimension,
    secondWeakest: secondWeakest.dimension,
    strongestDimension: strongest.dimension,
    promptSection: promptLines.join("\n"),
    hasEnoughData: true,
  }
}

// ─── Internal Helpers ────────────────────────────────────────────────────────

interface RankedDimension {
  dimension: SkillDimension
  score: number
}

/**
 * Weighted average favoring recent sessions (exponential decay).
 * Most recent session gets weight 1.0, each older session decays by 0.7.
 */
function computeWeightedAverage(profiles: SkillProfile[]): SkillProfile {
  const DECAY = 0.7
  let totalWeight = 0
  const sums = { speed: 0, methodology: 0, riskAssessment: 0, technicalDepth: 0, communication: 0, correctness: 0, pressureResilience: 0 }
  const optionalCounts = { correctness: 0, pressureResilience: 0 }

  for (let i = 0; i < profiles.length; i++) {
    const weight = Math.pow(DECAY, i)
    totalWeight += weight
    const p = profiles[i]!
    sums.speed += p.speed * weight
    sums.methodology += p.methodology * weight
    sums.riskAssessment += p.riskAssessment * weight
    sums.technicalDepth += p.technicalDepth * weight
    sums.communication += p.communication * weight
    if (p.correctness !== undefined) { sums.correctness += p.correctness * weight; optionalCounts.correctness += weight }
    if (p.pressureResilience !== undefined) { sums.pressureResilience += p.pressureResilience * weight; optionalCounts.pressureResilience += weight }
  }

  return {
    speed: sums.speed / totalWeight,
    methodology: sums.methodology / totalWeight,
    riskAssessment: sums.riskAssessment / totalWeight,
    technicalDepth: sums.technicalDepth / totalWeight,
    communication: sums.communication / totalWeight,
    correctness: optionalCounts.correctness > 0 ? sums.correctness / optionalCounts.correctness : undefined,
    pressureResilience: optionalCounts.pressureResilience > 0 ? sums.pressureResilience / optionalCounts.pressureResilience : undefined,
  }
}

/**
 * Rank dimensions from weakest (index 0) to strongest.
 * Optional dimensions (correctness, pressureResilience) are included only when data is available.
 */
function rankDimensions(profile: SkillProfile): RankedDimension[] {
  const coreDimensions: SkillDimension[] = ["speed", "methodology", "riskAssessment", "technicalDepth", "communication"]
  const optionalDimensions: SkillDimension[] = ["correctness", "pressureResilience"]

  const allDimensions = [
    ...coreDimensions,
    ...optionalDimensions.filter((d) => profile[d] !== undefined),
  ]

  return allDimensions
    .map((d) => ({ dimension: d, score: profile[d] ?? 50 }))
    .sort((a, b) => a.score - b.score)
}
