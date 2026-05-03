/**
 * Scenario Parser
 *
 * Parses and validates LLM JSON responses into a Scenario object.
 * Supports dynamic ActionIds — no hardcoded action chains.
 */

import { z } from "zod"
import type { Scenario, ActionId, Effect } from "@/types/simulation"
import { logger, LogCategory } from "@/lib/utils/logger"

// ─── Zod Schemas ──────────────────────────────────────────────────────────────

const nodekindSchema = z.enum(["attacker", "identity", "compute", "role", "data", "unknown"])
const nodeStateSchema = z.enum(["hidden", "unknown", "suspicious", "compromised", "contained", "safe"])
const edgeKindSchema = z.enum(["credential-leak", "assume-role", "lateral-movement", "trust-exploit", "api-call"])
const edgeStateSchema = z.enum(["hidden", "discovered", "active", "blocked"])
const actionIdSchema = z.enum([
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
  "status",
])
const actionStateSchema = z.enum(["available", "recommended", "locked", "executed"])
const stageIdSchema = z.enum(["alert", "investigation", "discovery", "containment", "debrief"])
const artifactKindSchema = z.enum(["cloudtrail", "trust-policy", "timeline", "terminal-output"])
const chatRoleSchema = z.enum(["security-lead", "iam-team", "cloud-ops", "threat-intel"])

const terminalEntrySchema = z.object({
  kind: z.enum(["command", "output", "warn", "error", "system", "blank", "highlight"]),
  text: z.string(),
})

const chatMessageSchema = z.object({
  role: chatRoleSchema,
  roleLabel: z.string().nullish(),
  text: z.string().min(1),
  timestamp: z.string().min(1),
  highlight: z.array(z.string()).nullish(),
})

const effectSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("node-state"), nodeId: z.string().min(1), state: nodeStateSchema }),
  z.object({ type: z.literal("edge-state"), edgeId: z.string().min(1), state: edgeStateSchema }),
  z.object({ type: z.literal("score"), delta: z.number() }),
  z.object({ type: z.literal("threat"), delta: z.number() }),
  z.object({ type: z.literal("chat"), message: chatMessageSchema }),
  z.object({ type: z.literal("unlock-action"), actionId: actionIdSchema }),
  z.object({ type: z.literal("lock-action"), actionId: actionIdSchema }),
  z.object({ type: z.literal("recommend-action"), actionId: actionIdSchema }),
  z.object({ type: z.literal("unlock-artifact"), artifactId: z.string().min(1) }),
  z.object({ type: z.literal("advance-stage") }),
  z.object({ type: z.literal("game-over"), reason: z.string().min(1) }),
])

const simNodeSchema = z.object({
  id: z.string().min(1),
  kind: nodekindSchema,
  label: z.string().min(1),
  sublabel: z.string().nullish(),
  state: nodeStateSchema,
  icon: z.string().min(1),
  metadata: z.record(z.coerce.string()).nullish(),
})

const simEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  kind: edgeKindSchema,
  label: z.string().nullish(),
  state: edgeStateSchema,
})

const actionTradeoffSchema = z.object({
  benefit:     z.string().min(5),
  cost:        z.string().min(5),
  optimalWhen: z.string().min(5),
})

const gameActionSchema = z.object({
  id: actionIdSchema,
  label: z.string().min(1),
  description: z.string().min(1),
  command: z.string().min(1),
  terminalOutput: z.array(terminalEntrySchema).default([]),
  targetNodeId: z.string().nullish(),
  state: actionStateSchema,
  tradeoff: actionTradeoffSchema.nullish(),
})

const artifactSchema = z.object({
  id: z.string().min(1),
  kind: artifactKindSchema,
  title: z.string().min(1),
  content: z.string().min(1),
  visibleOnStart: z.boolean(),
})

const queryableEvidenceSchema = z.object({
  id: z.string().min(1),
  triggerPatterns: z.array(z.string().min(1)).min(1).max(5),
  output: z.array(terminalEntrySchema).min(1).max(5),
  requiresAction: actionIdSchema.nullish(),
  scoreBonus: z.number().int().min(0).max(150).nullish(),
  hint: z.string().nullish(),
})

const stageSchema = z.object({
  id: stageIdSchema,
  label: z.string().min(1),
  objective: z.string().min(1),
  durationSeconds: z.number().int().min(0),
})

const attackerEventSchema = z.object({
  id: z.string().min(1),
  triggerAfterSeconds: z.number().int().min(0),
  triggerIfStageIs: stageIdSchema.nullish(),
  effects: z.array(effectSchema).min(1),
})

const actionEffectsSchema = z.record(actionIdSchema, z.array(effectSchema))

const actionFeedbackEntrySchema = z.object({
  correctFeedback: z.string().min(1),
  prematureFeedback: z.string().min(1),
  skillTested: z.string().min(1),
})

const scenarioSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(100),
  subtitle: z.string().min(1),
  narrative: z.string().min(50),
  difficulty: z.enum(["easy", "medium", "hard"]),
  category: z.string().min(1),
  estimatedMinutes: z.string().min(1),
  scope: z.string().nullish(),
  criticalNodeId: z.string().nullish(),
  objectives: z.array(z.string().min(1)).min(1),
  stages: z.array(stageSchema).min(4).max(5), // Easy: 4 stages (no discovery). Medium/Hard: 5 stages.
  nodes: z.array(simNodeSchema).min(2),
  edges: z.array(simEdgeSchema).min(1),
  actions: z.array(gameActionSchema).min(1),
  artifacts: z.array(artifactSchema).min(1),
  attackerEvents: z.array(attackerEventSchema).min(1),
  initialChat: z.array(chatMessageSchema).min(1),
  actionEffects: actionEffectsSchema,
  // Gameplay enhancement fields (optional)
  optimalSequence: z.array(actionIdSchema).nullish(),
  actionFeedback: z.record(actionIdSchema, actionFeedbackEntrySchema).nullish(),
  queryableEvidence: z.array(queryableEvidenceSchema).max(4).nullish(),
  // Synchronization & telemetry design — present in all well-formed challenges
  challengeDesign: z.object({
    hiloConductor: z.string().min(1),
    narrativeFrame: z.enum(["A", "B", "C", "D", "E", "F"]),
    fictionalContext: z.object({
      companyName: z.string().min(1),
      companySector: z.string().min(1),
      caseNumber: z.string().min(1),
      stakes: z.string().min(1),
      timeContext: z.string().min(1),
    }),
    trapMap: z.record(
      z.string(),
      z.object({
        archetype: z.enum(["T1", "T2", "T3", "T4", "T5", "T6"]),
        deliveryMode: z.enum(["A", "B", "C"]),
        stageId: stageIdSchema,
        socialTrigger: z.string().nullish(),
      })
    ).optional(),
    // Attacker profile — determines which IR decision is correct in this scenario
    attackerProfile: z.enum([
      "smash-and-grab",
      "apt-persistent",
      "insider",
      "ransomware-staged",
      "supply-chain",
    ]).optional(),
    // Pivot moment — mid-challenge revelation (required for medium/hard)
    pivotMoment: z.object({
      triggerAfterActions: z.number().int().min(1),
      reveal: z.string().min(10),
      effect: z.enum(["new-vector", "scope-expansion", "false-lead", "insider-reveal"]),
      chatMessage: chatMessageSchema,
    }).nullish(),
    // Debrief narrative — scenario-accurate consequence story
    debriefNarrative: z.object({
      outcome: z.enum(["success", "partial", "failure"]),
      headline: z.string().min(5),
      missedEvidence: z.array(z.string()),
      propagatedConsequences: z.array(z.string()),
      attackerAchievedGoal: z.boolean(),
      alternativePath: z.string().min(10),
    }).nullish(),
  }).nullish(),
  // MITRE ATT&CK anchor — injected by the generator when nistMapping is provided
  mitreTechniqueId: z.string().optional(),
  mitreTechniqueName: z.string().optional(),
  mitreTacticId: z.string().optional(),
  mitreSubTechniqueId: z.string().optional(),
})

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Parse and validate raw LLM JSON response into a Scenario.
 * Throws if the response is malformed or fails validation.
 */
export async function parseScenarioResponse(response: string): Promise<Scenario> {
  // Diagnostic logging — helps debug LLM output issues
  logger.info(LogCategory.LLM, "parse_scenario", "Parsing LLM response", {
    data: {
      responseLength: response.length,
      startsWithBrace: response.trimStart().startsWith("{"),
      first200: response.substring(0, 200),
      last200: response.substring(Math.max(0, response.length - 200)),
    },
  })

  const jsonString = extractJSON(response)

  logger.debug(LogCategory.LLM, "parse_scenario", "JSON extracted", {
    data: {
      extractedLength: jsonString.length,
      first100: jsonString.substring(0, 100),
      last100: jsonString.substring(Math.max(0, jsonString.length - 100)),
    },
  })

  let parsed: unknown
  try {
    parsed = JSON.parse(jsonString)
  } catch (jsonError) {
    const errorMsg = jsonError instanceof Error ? jsonError.message : String(jsonError)
    logger.error(LogCategory.LLM, "parse_scenario", "JSON.parse failed after extraction", {
      error: new Error(errorMsg),
      data: {
        responseLength: response.length,
        extractedLength: jsonString.length,
        jsonErrorMessage: errorMsg,
        // Log a window around where the error likely is
        extractedLast300: jsonString.substring(Math.max(0, jsonString.length - 300)),
      },
    })
    throw new Error(`LLM response is not valid JSON: ${errorMsg}`)
  }

  const result = scenarioSchema.safeParse(parsed)
  if (!result.success) {
    const issues = result.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ")
    throw new Error(`Scenario validation failed: ${issues}`)
  }

  const normalized = normalizeForProgressiveReveal(result.data as Scenario)
  const patched = patchUnlockChain(patchGameOver(normalized))
  return patched
}

/**
 * Generate a retry prompt when scenario parsing fails.
 */
export function generateScenarioRetryPrompt(error: string, difficulty?: string): string {
  const isEasy = difficulty === "easy"
  const stagesNote = isEasy
    ? '"stages" has exactly 4 entries: alert, investigation, containment, debrief (NO discovery stage)'
    : '"stages" has exactly 5 entries: alert, investigation, discovery, containment, debrief'
  const actionsNote = isEasy
    ? '"actions" includes exactly 7 ActionIds: assess-alert, collect-evidence, analyze-indicators, contain-primary, eradicate-root, document-findings, status'
    : '"actions" includes all 11 ActionIds: assess-alert, collect-evidence, analyze-indicators, map-attack, assess-impact, contain-primary, contain-secondary, eradicate-root, verify-recover, document-findings, status'

  return `The previous response had validation errors: ${error}

Please regenerate the scenario ensuring:
1. All required fields are present (id, title, subtitle, narrative, stages, nodes, edges, actions, artifacts, attackerEvents, initialChat, actionEffects, challengeDesign)
2. ${stagesNote}
3. ${actionsNote}
4. Each action has "command" (string) and "terminalOutput" (TerminalEntry[]) fields
5. "actionEffects" has an entry for every ActionId
6. All nodeId and edgeId values inside actionEffects match the ids defined in "nodes" and "edges"
7. All enum values match the allowed values exactly (no typos)
8. The response is a single valid JSON object with no markdown or extra text
9. Progressive revelation: nodes start "hidden" (entry point: "unknown"), edges start "hidden", max 2 actions "available"
10. document-findings must include { "type": "game-over", "reason": "success" }
11. "challengeDesign" must be fully present with hiloConductor, narrativeFrame, fictionalContext, and trapMap`
}

// ─── Progressive Revelation Normalization ────────────────────────────────────

function normalizeForProgressiveReveal(scenario: Scenario): Scenario {
  const difficulty = scenario.difficulty ?? "medium"

  // Find entry point
  const targetedNodeIds = new Set(scenario.edges.map((e) => e.target))
  const entryNode =
    scenario.nodes.find((n) => n.kind === "attacker") ??
    scenario.nodes.find((n) => !targetedNodeIds.has(n.id)) ??
    scenario.nodes[0]

  // Normalize nodes
  const nodes = scenario.nodes.map((n) => {
    if (n.id === entryNode?.id) {
      const safeState = n.state === "hidden" ? "unknown" : n.state === "compromised" ? "suspicious" : n.state
      return { ...n, state: safeState as typeof n.state }
    }
    return { ...n, state: "hidden" as const }
  })

  // Normalize edges
  const edges = scenario.edges.map((e) => ({ ...e, state: "hidden" as const }))

  // Difficulty-based action normalization — always show up to 3 actions
  const MAX_AVAILABLE = 3
  let availableCount = 0
  const actions = scenario.actions.map((a) => {
    if (a.state === "executed" || a.state === "locked") return a
    if (availableCount < MAX_AVAILABLE && (a.state === "available" || a.state === "recommended")) {
      availableCount++
      // Medium/hard: strip "recommended" — player decides without guidance
      if (difficulty !== "easy" && a.state === "recommended") {
        return { ...a, state: "available" as const }
      }
      return a
    }
    return { ...a, state: "locked" as const }
  })

  // Normalize initialChat: cap at 5 (Junior needs 4-5, others 1-3)
  const initialChat = scenario.initialChat.slice(0, 5)

  // Preserve artifacts visibleOnStart as generated — Junior needs 2+ visible at start
  const artifacts = scenario.artifacts

  // Validate optimalSequence: must be a valid subset of scenario actions
  const validActionIds = new Set(scenario.actions.map((a) => a.id))
  let optimalSequence = scenario.optimalSequence
  if (optimalSequence) {
    const allValid = optimalSequence.every((id) => validActionIds.has(id) && id !== "status")
    if (!allValid || optimalSequence.length < 5) {
      // Invalid — fall back to standard chain order
      optimalSequence = ACTION_CHAIN_ORDER.filter((id) => validActionIds.has(id) && id !== "status")
    }
  }

  // Medium/hard: strip recommend-action effects from actionEffects
  let actionEffects = scenario.actionEffects
  if (difficulty !== "easy") {
    const stripped: typeof actionEffects = {}
    for (const [key, effects] of Object.entries(actionEffects)) {
      stripped[key as ActionId] = effects.filter((e) => e.type !== "recommend-action")
    }
    actionEffects = stripped
  }

  // Inject and normalize score effects.
  // LLMs under token pressure either omit score effects entirely, or generate
  // values that are too low (30-50) compared to the rubric standard (100-150).
  // This pass ensures every non-status action has a correct score delta:
  //   - trap actions: negative (-50 to -150); default -75 if missing or positive
  //   - document-findings: always 150 (highest-value closing action)
  //   - all other actions: minimum 100; never below that threshold
  const MIN_CORRECT_DELTA = 100
  const DOCUMENT_DELTA   = 150
  const DEFAULT_TRAP_DELTA = -75

  // Build trap set from challengeDesign if available
  const trapActionIds = new Set<string>(
    scenario.challengeDesign?.trapMap ? Object.keys(scenario.challengeDesign.trapMap) : []
  )

  const scoredEffects: typeof actionEffects = {}
  for (const action of scenario.actions) {
    if (action.id === "status") continue
    const effects: Effect[] = [...(actionEffects[action.id] ?? [])]

    const existingScoreIdx = effects.findIndex((e) => e.type === "score")
    const isTrap = trapActionIds.has(action.id)
    const isDocumentFindings = action.id === "document-findings"

    if (existingScoreIdx === -1) {
      // Missing score — inject the correct default
      const delta = isTrap ? DEFAULT_TRAP_DELTA : isDocumentFindings ? DOCUMENT_DELTA : MIN_CORRECT_DELTA
      effects.unshift({ type: "score", delta })
    } else {
      // Score exists — normalize if out of range
      const existing = effects[existingScoreIdx]
      if (existing.type === "score") {
        let normalized = existing.delta
        if (isTrap && normalized >= 0) {
          normalized = DEFAULT_TRAP_DELTA               // trap must be negative
        } else if (isDocumentFindings && normalized < DOCUMENT_DELTA) {
          normalized = DOCUMENT_DELTA                   // closing action always 150
        } else if (!isTrap && normalized < MIN_CORRECT_DELTA) {
          normalized = MIN_CORRECT_DELTA                // correct actions: floor at 100
        }
        if (normalized !== existing.delta) {
          effects[existingScoreIdx] = { type: "score", delta: normalized }
        }
      }
    }

    scoredEffects[action.id] = effects
  }
  actionEffects = { ...actionEffects, ...scoredEffects }

  return { ...scenario, nodes, edges, actions, initialChat, artifacts, optimalSequence, actionEffects }
}

// ─── Gameplay correctness patches ────────────────────────────────────────────

/**
 * Standard unlock predecessors for the generic IR action chain.
 */
const STANDARD_UNLOCKERS: Partial<Record<ActionId, ActionId[]>> = {
  "collect-evidence":    ["assess-alert"],
  "analyze-indicators":  ["assess-alert", "collect-evidence"],
  "map-attack":          ["analyze-indicators"],
  "assess-impact":       ["analyze-indicators", "map-attack"],
  "contain-primary":     ["map-attack", "assess-impact"],
  "contain-secondary":   ["assess-impact", "contain-primary"],
  "eradicate-root":      ["contain-primary", "contain-secondary"],
  "verify-recover":      ["eradicate-root"],
  "document-findings":   ["verify-recover"],
}

const ACTION_CHAIN_ORDER: ActionId[] = [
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
  "status",
]

function patchUnlockChain(scenario: Scenario): Scenario {
  const reachable = new Set<ActionId>()
  const scenarioActionIds = new Set(scenario.actions.map((a) => a.id))

  for (const action of scenario.actions) {
    if (action.state === "available" || action.state === "recommended") {
      reachable.add(action.id)
    }
  }

  const patchedEffects: Record<string, Effect[]> = { ...scenario.actionEffects }
  for (const effects of Object.values(patchedEffects)) {
    for (const effect of effects) {
      if (effect.type === "unlock-action") {
        reachable.add(effect.actionId)
      }
    }
  }

  const unreachable = ACTION_CHAIN_ORDER.filter(
    (id) =>
      scenarioActionIds.has(id) &&
      !reachable.has(id) &&
      scenario.actions.find((a) => a.id === id)?.state === "locked"
  )

  if (unreachable.length === 0) return scenario

  for (const actionId of unreachable) {
    const candidates = STANDARD_UNLOCKERS[actionId] ?? []

    const parent =
      candidates.find((c) => reachable.has(c) && scenarioActionIds.has(c)) ??
      candidates.find((c) => scenarioActionIds.has(c)) ??
      (scenarioActionIds.size > 0 ? Array.from(scenarioActionIds)[0] : undefined)

    if (!parent) continue

    const parentEffects: Effect[] = [...(patchedEffects[parent] ?? [])]
    const alreadyUnlocks = parentEffects.some(
      (e) => e.type === "unlock-action" && e.actionId === actionId
    )
    if (!alreadyUnlocks) {
      parentEffects.push({ type: "unlock-action", actionId })
      patchedEffects[parent] = parentEffects
    }

    reachable.add(actionId)
  }

  return { ...scenario, actionEffects: patchedEffects as Scenario["actionEffects"] }
}

/**
 * Ensure the scenario has at least one game-over: success condition.
 * Injects into document-findings if missing.
 */
function patchGameOver(scenario: Scenario): Scenario {
  const hasSuccessGameOver = Object.values(scenario.actionEffects).some((effects) =>
    effects.some((e) => e.type === "game-over" && e.reason === "success")
  )

  if (hasSuccessGameOver) return scenario

  // Inject into document-findings (final action in the generic chain)
  const target: ActionId = "document-findings"
  const existing: Effect[] = [...(scenario.actionEffects[target] ?? [])]
  const patchedEffects = {
    ...scenario.actionEffects,
    [target]: [...existing, { type: "game-over" as const, reason: "success" }],
  }

  return { ...scenario, actionEffects: patchedEffects }
}

// ─── Private helpers ──────────────────────────────────────────────────────────

/**
 * Extract and repair JSON from an LLM response.
 *
 * Strategy:
 * 1. Strip markdown fences and surrounding prose
 * 2. Try JSON.parse directly (fast path)
 * 3. Find the outermost balanced `{…}` via brace counting (handles prose around JSON)
 * 4. If no balanced object found (truncated), repair by closing open structures
 */
function extractJSON(response: string): string {
  let cleaned = response.trim()

  // Strip markdown code fences (```json … ``` or ``` … ```)
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "")
  cleaned = cleaned.replace(/\s*```\s*$/, "")
  cleaned = cleaned.trim()

  // Fast path: already valid JSON
  try {
    JSON.parse(cleaned)
    return cleaned
  } catch {
    // continue to extraction
  }

  // Find the outermost `{…}` by scanning for the first `{` and tracking depth
  const startIdx = cleaned.indexOf("{")
  if (startIdx === -1) {
    return cleaned // no JSON object at all — will fail at caller
  }

  let depth = 0
  let inString = false
  let escaped = false
  let endIdx = -1

  for (let i = startIdx; i < cleaned.length; i++) {
    const char = cleaned[i]

    if (escaped) { escaped = false; continue }
    if (char === "\\") { escaped = true; continue }
    if (char === '"') { inString = !inString; continue }
    if (inString) continue

    if (char === "{") depth++
    else if (char === "}") {
      depth--
      if (depth === 0) {
        endIdx = i
        break
      }
    }
  }

  // Found a balanced object — extract it
  if (endIdx !== -1) {
    const candidate = cleaned.slice(startIdx, endIdx + 1)
    try {
      JSON.parse(candidate)
      return candidate
    } catch {
      // Balanced braces but invalid JSON (e.g., trailing commas, bad escapes)
      // Try repairing common issues
      return repairJSON(candidate)
    }
  }

  // No balanced object — truncated response. Repair it.
  return repairTruncatedJSON(cleaned.slice(startIdx))
}

/**
 * Repair common JSON issues that don't involve truncation:
 * - Trailing commas before } or ]
 * - Single-quoted strings
 */
function repairJSON(json: string): string {
  let fixed = json
  // Remove trailing commas before closing brackets/braces (outside strings)
  fixed = fixed.replace(/,\s*([}\]])/g, "$1")
  return fixed
}

/**
 * Repair truncated JSON by:
 * 1. Trimming partial tokens (incomplete strings, dangling commas/colons)
 * 2. Closing all open brackets and braces
 */
function repairTruncatedJSON(truncated: string): string {
  let result = truncated

  // Track open structures
  let braces = 0
  let brackets = 0
  let inString = false
  let escaped = false

  for (const char of result) {
    if (escaped) { escaped = false; continue }
    if (char === "\\") { escaped = true; continue }
    if (char === '"') { inString = !inString; continue }
    if (inString) continue

    if (char === "{") braces++
    else if (char === "}") braces--
    else if (char === "[") brackets++
    else if (char === "]") brackets--
  }

  // If we're inside an unclosed string, close it
  if (inString) {
    result += '"'
  }

  // Trim trailing partial content: dangling commas, colons, incomplete key-value pairs
  // Work backwards from the end to find a clean cut point
  result = result.replace(/,\s*$/, "")
  result = result.replace(/:\s*$/, ': null')
  result = result.replace(/,\s*"[^"]*$/, "")  // Remove incomplete key after comma

  // Recount after trimming (the trim may have changed counts)
  braces = 0
  brackets = 0
  inString = false
  escaped = false

  for (const char of result) {
    if (escaped) { escaped = false; continue }
    if (char === "\\") { escaped = true; continue }
    if (char === '"') { inString = !inString; continue }
    if (inString) continue

    if (char === "{") braces++
    else if (char === "}") braces--
    else if (char === "[") brackets++
    else if (char === "]") brackets--
  }

  // Close unclosed brackets then braces (inner-to-outer)
  while (brackets > 0) { result += "]"; brackets-- }
  while (braces > 0) { result += "}"; braces-- }

  return result
}
