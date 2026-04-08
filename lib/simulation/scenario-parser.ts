/**
 * Scenario Parser
 *
 * Zod schemas for scenario validation + post-generation normalization.
 * With Vercel AI SDK, JSON extraction is no longer needed — `generateObject`
 * handles structured output via tool_use (Anthropic) or json_schema (OpenAI).
 */

import { z } from "zod"
import type { Scenario, ActionId, Effect } from "@/types/simulation"

// ─── Zod Schemas (exported for use by generateObject) ────────────────────────

export const nodekindSchema = z.enum(["attacker", "identity", "compute", "role", "data", "unknown"])
export const nodeStateSchema = z.enum(["hidden", "unknown", "suspicious", "compromised", "contained", "safe"])
export const edgeKindSchema = z.enum(["credential-leak", "assume-role", "lateral-movement", "trust-exploit", "api-call"])
export const edgeStateSchema = z.enum(["hidden", "discovered", "active", "blocked"])
export const actionIdSchema = z.enum([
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
  roleLabel: z.string().nullable(),
  text: z.string(),
  timestamp: z.string(),
  highlight: z.array(z.string()).nullable(),
})

const effectSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("node-state"), nodeId: z.string(), state: nodeStateSchema }),
  z.object({ type: z.literal("edge-state"), edgeId: z.string(), state: edgeStateSchema }),
  z.object({ type: z.literal("score"), delta: z.number() }),
  z.object({ type: z.literal("threat"), delta: z.number() }),
  z.object({ type: z.literal("chat"), message: chatMessageSchema }),
  z.object({ type: z.literal("unlock-action"), actionId: actionIdSchema }),
  z.object({ type: z.literal("lock-action"), actionId: actionIdSchema }),
  z.object({ type: z.literal("recommend-action"), actionId: actionIdSchema }),
  z.object({ type: z.literal("unlock-artifact"), artifactId: z.string() }),
  z.object({ type: z.literal("advance-stage") }),
  z.object({ type: z.literal("game-over"), reason: z.string() }),
])

const simNodeSchema = z.object({
  id: z.string(),
  kind: nodekindSchema,
  label: z.string(),
  sublabel: z.string().nullable(),
  state: nodeStateSchema,
  icon: z.string(),
  metadata: z.array(z.object({ key: z.string(), value: z.string() })).nullable(),
})

const simEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  kind: edgeKindSchema,
  label: z.string().nullable(),
  state: edgeStateSchema,
})

const gameActionSchema = z.object({
  id: actionIdSchema,
  label: z.string(),
  description: z.string(),
  command: z.string(),
  terminalOutput: z.array(terminalEntrySchema),
  targetNodeId: z.string().nullable(),
  state: actionStateSchema,
})

const artifactSchema = z.object({
  id: z.string(),
  kind: artifactKindSchema,
  title: z.string(),
  content: z.string(),
  visibleOnStart: z.boolean(),
})

const stageSchema = z.object({
  id: stageIdSchema,
  label: z.string(),
  objective: z.string(),
  durationSeconds: z.number(),
})

const attackerEventSchema = z.object({
  id: z.string(),
  triggerAfterSeconds: z.number(),
  triggerIfStageIs: stageIdSchema.nullable(),
  effects: z.array(effectSchema),
})

const actionEffectsSchema = z.object({
  "assess-alert": z.array(effectSchema),
  "collect-evidence": z.array(effectSchema),
  "analyze-indicators": z.array(effectSchema),
  "map-attack": z.array(effectSchema),
  "assess-impact": z.array(effectSchema),
  "contain-primary": z.array(effectSchema),
  "contain-secondary": z.array(effectSchema),
  "eradicate-root": z.array(effectSchema),
  "verify-recover": z.array(effectSchema),
  "document-findings": z.array(effectSchema),
  "status": z.array(effectSchema),
})

const actionFeedbackEntrySchema = z.object({
  correctFeedback: z.string(),
  prematureFeedback: z.string(),
  skillTested: z.string(),
})

/**
 * Main Zod schema for scenario validation.
 * Used by `generateObject()` in the AI SDK to force structured output.
 */
export const scenarioSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string(),
  narrative: z.string(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  category: z.string(),
  estimatedMinutes: z.string(),
  scope: z.string().nullable(),
  criticalNodeId: z.string().nullable(),
  objectives: z.array(z.string()),
  stages: z.array(stageSchema),
  nodes: z.array(simNodeSchema),
  edges: z.array(simEdgeSchema),
  actions: z.array(gameActionSchema),
  artifacts: z.array(artifactSchema),
  attackerEvents: z.array(attackerEventSchema),
  initialChat: z.array(chatMessageSchema),
  actionEffects: actionEffectsSchema,
  // Gameplay enhancement fields
  optimalSequence: z.array(actionIdSchema).nullable(),
  actionFeedback: z.array(z.object({
    actionId: z.string(),
    correctFeedback: z.string(),
    prematureFeedback: z.string(),
    skillTested: z.string(),
  })).nullable(),
})

/** Inferred type from the Zod schema */
export type ScenarioRaw = z.infer<typeof scenarioSchema>

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Normalize and patch a validated scenario object.
 * Called after `generateObject` returns the raw structured output.
 *
 * Applies:
 * 1. Progressive revelation (hide nodes/edges, limit available actions)
 * 2. Unlock chain patching (ensure all actions are reachable)
 * 3. Game-over injection (ensure success condition exists)
 */
export function normalizeAndPatchScenario(raw: ScenarioRaw): Scenario {
  // Convert LLM-friendly formats to internal types:
  // 1. metadata: array of {key,value} → Record<string, string>
  const nodes = raw.nodes.map((n) => ({
    ...n,
    metadata: n.metadata
      ? Object.fromEntries(n.metadata.map((m) => [m.key, m.value]))
      : null,
  }))

  // 2. actionEffects: explicit object is structurally compatible with Record<ActionId, Effect[]>
  // 3. actionFeedback: array of entries → Record<ActionId, entry>
  const actionFeedback = raw.actionFeedback
    ? Object.fromEntries(
        raw.actionFeedback.map((f) => [
          f.actionId,
          { correctFeedback: f.correctFeedback, prematureFeedback: f.prematureFeedback, skillTested: f.skillTested },
        ])
      )
    : undefined

  const scenario = { ...raw, nodes, actionFeedback } as unknown as Scenario
  const normalized = normalizeForProgressiveReveal(scenario)
  return patchUnlockChain(patchGameOver(normalized))
}

/**
 * Generate a retry prompt when scenario generation fails.
 */
export function generateScenarioRetryPrompt(error: string): string {
  return `The previous response had validation errors: ${error}

Please regenerate the scenario ensuring:
1. All required fields are present (id, title, subtitle, narrative, stages, nodes, edges, actions, artifacts, attackerEvents, initialChat, actionEffects)
2. "stages" has exactly 5 entries covering: alert, investigation, discovery, containment, debrief
3. "actions" includes all 11 ActionIds: assess-alert, collect-evidence, analyze-indicators, map-attack, assess-impact, contain-primary, contain-secondary, eradicate-root, verify-recover, document-findings, status
4. Each action has "command" (string) and "terminalOutput" (TerminalEntry[]) fields
5. "actionEffects" has an entry for every ActionId
6. All nodeId and edgeId values inside actionEffects match the ids defined in "nodes" and "edges"
7. All enum values match the allowed values exactly (no typos)
8. Progressive revelation: nodes start "hidden" (entry point: "unknown"), edges start "hidden", max 2 actions "available"
9. document-findings must include { "type": "game-over", "reason": "success" }`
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

  // Normalize initialChat: max 2 messages
  const initialChat = scenario.initialChat.slice(0, 2)

  // Normalize artifacts: none visible on start
  const artifacts = scenario.artifacts.map((a) => ({ ...a, visibleOnStart: false }))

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

  return { ...scenario, nodes, edges, actions, initialChat, artifacts, optimalSequence, actionEffects }
}

// ─── Gameplay correctness patches ────────────────────────────────────────────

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

function patchGameOver(scenario: Scenario): Scenario {
  const hasSuccessGameOver = Object.values(scenario.actionEffects).some((effects) =>
    effects.some((e) => e.type === "game-over" && e.reason === "success")
  )

  if (hasSuccessGameOver) return scenario

  const target: ActionId = "document-findings"
  const existing: Effect[] = [...(scenario.actionEffects[target] ?? [])]
  const patchedEffects = {
    ...scenario.actionEffects,
    [target]: [...existing, { type: "game-over" as const, reason: "success" }],
  }

  return { ...scenario, actionEffects: patchedEffects }
}
