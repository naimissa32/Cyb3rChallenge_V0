/**
 * Scenario Parser
 *
 * Zod schemas for scenario validation + post-generation normalization.
 * With Vercel AI SDK, JSON extraction is no longer needed — `generateObject`
 * handles structured output via tool_use (Anthropic) or json_schema (OpenAI).
 *
 * IMPORTANT — Provider schema constraints:
 * - Anthropic tool_use: max 16 parameters with union types (nullable/anyOf)
 * - Anthropic tool_use: minItems only supports 0 or 1
 * - Anthropic tool_use: additionalProperties must be false (no z.record())
 * - OpenAI strict mode: all properties must be required, no additionalProperties
 *
 * Strategy: ZERO nullable fields, ZERO discriminatedUnion. Use empty strings,
 * empty arrays, and zeros for "not applicable" values. Convert to internal
 * types (with null/undefined) in normalizeAndPatchScenario.
 */

import { z } from "zod"
import type { Scenario, ActionId, Effect, ChatMessage } from "@/types/simulation"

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

const effectTypeSchema = z.enum([
  "node-state", "edge-state", "score", "threat", "chat",
  "unlock-action", "lock-action", "recommend-action",
  "unlock-artifact", "advance-stage", "game-over",
])

const terminalEntrySchema = z.object({
  kind: z.enum(["command", "output", "warn", "error", "system", "blank", "highlight"]),
  text: z.string(),
})

// Chat message — no nullable fields (use empty string / empty array)
const chatMessageSchema = z.object({
  role: chatRoleSchema,
  roleLabel: z.string(),        // empty string if not applicable
  text: z.string(),
  timestamp: z.string(),
  highlight: z.array(z.string()), // empty array if none
})

// Effect — FLAT object instead of discriminatedUnion to avoid anyOf explosion.
// All fields present; unused fields get empty string / 0 / empty array.
// Converted to the internal discriminated Effect type in normalizeAndPatchScenario.
const effectSchema = z.object({
  type: effectTypeSchema,
  nodeId: z.string(),           // for node-state
  edgeId: z.string(),           // for edge-state
  state: z.string(),            // for node-state / edge-state (enum value as string)
  delta: z.number(),            // for score / threat
  actionId: z.string(),         // for unlock-action / lock-action / recommend-action
  artifactId: z.string(),       // for unlock-artifact
  reason: z.string(),           // for game-over
  // Inlined chat message fields (for type === "chat")
  chatRole: z.string(),         // ChatRole value
  chatRoleLabel: z.string(),
  chatText: z.string(),
  chatTimestamp: z.string(),
  chatHighlight: z.array(z.string()),
})

const simNodeSchema = z.object({
  id: z.string(),
  kind: nodekindSchema,
  label: z.string(),
  sublabel: z.string(),         // empty string if none
  state: nodeStateSchema,
  icon: z.string(),
  metadata: z.array(z.object({ key: z.string(), value: z.string() })), // empty array if none
})

const simEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  kind: edgeKindSchema,
  label: z.string(),            // empty string if none
  state: edgeStateSchema,
})

const gameActionSchema = z.object({
  id: actionIdSchema,
  label: z.string(),
  description: z.string(),
  command: z.string(),
  terminalOutput: z.array(terminalEntrySchema),
  targetNodeId: z.string(),     // empty string if none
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
  triggerIfStageIs: z.string(), // StageId value or empty string for "no condition"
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

/**
 * Main Zod schema for scenario validation.
 * Used by `generateObject()` in the AI SDK to force structured output.
 *
 * ZERO nullable fields, ZERO unions — fully compatible with Anthropic tool_use
 * and OpenAI strict JSON Schema mode.
 */
export const scenarioSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string(),
  narrative: z.string(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  category: z.string(),
  estimatedMinutes: z.string(),
  scope: z.string(),              // empty string if not applicable
  criticalNodeId: z.string(),     // empty string if not applicable
  objectives: z.array(z.string()),
  stages: z.array(stageSchema),
  nodes: z.array(simNodeSchema),
  edges: z.array(simEdgeSchema),
  actions: z.array(gameActionSchema),
  artifacts: z.array(artifactSchema),
  attackerEvents: z.array(attackerEventSchema),
  initialChat: z.array(chatMessageSchema),
  actionEffects: actionEffectsSchema,
  // Gameplay enhancement fields — empty array/string means "not provided"
  optimalSequence: z.array(actionIdSchema),
  actionFeedback: z.array(z.object({
    actionId: z.string(),
    correctFeedback: z.string(),
    prematureFeedback: z.string(),
    skillTested: z.string(),
  })),
})

/** Inferred type from the Zod schema */
export type ScenarioRaw = z.infer<typeof scenarioSchema>

// ─── Flat effect → internal Effect conversion ─────────────────────────────────

type FlatEffect = z.infer<typeof effectSchema>

function convertFlatEffect(flat: FlatEffect): Effect {
  switch (flat.type) {
    case "node-state":
      return { type: "node-state", nodeId: flat.nodeId, state: flat.state as Effect & { type: "node-state" } extends { state: infer S } ? S : never }
    case "edge-state":
      return { type: "edge-state", edgeId: flat.edgeId, state: flat.state as Effect & { type: "edge-state" } extends { state: infer S } ? S : never }
    case "score":
      return { type: "score", delta: flat.delta }
    case "threat":
      return { type: "threat", delta: flat.delta }
    case "chat":
      return {
        type: "chat",
        message: {
          role: flat.chatRole as Omit<ChatMessage, "id">["role"],
          roleLabel: flat.chatRoleLabel || undefined,
          text: flat.chatText,
          timestamp: flat.chatTimestamp,
          highlight: flat.chatHighlight.length > 0 ? flat.chatHighlight : undefined,
        },
      }
    case "unlock-action":
      return { type: "unlock-action", actionId: flat.actionId as ActionId }
    case "lock-action":
      return { type: "lock-action", actionId: flat.actionId as ActionId }
    case "recommend-action":
      return { type: "recommend-action", actionId: flat.actionId as ActionId }
    case "unlock-artifact":
      return { type: "unlock-artifact", artifactId: flat.artifactId }
    case "advance-stage":
      return { type: "advance-stage" }
    case "game-over":
      return { type: "game-over", reason: flat.reason }
    default:
      return { type: "game-over", reason: "unknown-effect" }
  }
}

function convertEffectsArray(flats: FlatEffect[]): Effect[] {
  return flats.map(convertFlatEffect)
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Normalize and patch a validated scenario object.
 * Called after `generateObject` returns the raw structured output.
 *
 * Converts LLM-friendly flat schemas (no nullable, no unions) to the internal
 * Scenario type (with discriminated unions, optional fields, Record types).
 */
export function normalizeAndPatchScenario(raw: ScenarioRaw): Scenario {
  // 1. Convert nodes: metadata array → Record, empty string → undefined
  const nodes = raw.nodes.map((n) => ({
    id: n.id,
    kind: n.kind,
    label: n.label,
    sublabel: n.sublabel || undefined,
    state: n.state,
    icon: n.icon,
    metadata: n.metadata.length > 0
      ? Object.fromEntries(n.metadata.map((m) => [m.key, m.value]))
      : undefined,
  }))

  // 2. Convert edges: empty string → undefined
  const edges = raw.edges.map((e) => ({
    ...e,
    label: e.label || undefined,
  }))

  // 3. Convert actions: empty string → undefined
  const actions = raw.actions.map((a) => ({
    ...a,
    targetNodeId: a.targetNodeId || undefined,
  }))

  // 4. Convert initialChat: flat → internal ChatMessage (without id)
  const initialChat = raw.initialChat.map((m) => ({
    role: m.role,
    roleLabel: m.roleLabel || undefined,
    text: m.text,
    timestamp: m.timestamp,
    highlight: m.highlight.length > 0 ? m.highlight : undefined,
  }))

  // 5. Convert actionEffects: flat effects → discriminated union Effects
  const actionEffects: Partial<Record<ActionId, Effect[]>> = {}
  for (const [key, flatEffects] of Object.entries(raw.actionEffects)) {
    actionEffects[key as ActionId] = convertEffectsArray(flatEffects)
  }

  // 6. Convert attackerEvents: flat effects + empty string triggerIfStageIs → undefined
  const attackerEvents = raw.attackerEvents.map((e) => ({
    id: e.id,
    triggerAfterSeconds: e.triggerAfterSeconds,
    triggerIfStageIs: (e.triggerIfStageIs || undefined) as import("@/types/simulation").StageId | undefined,
    effects: convertEffectsArray(e.effects),
  }))

  // 7. Convert actionFeedback: array → Record
  const actionFeedback = raw.actionFeedback.length > 0
    ? Object.fromEntries(
        raw.actionFeedback.map((f) => [
          f.actionId,
          { correctFeedback: f.correctFeedback, prematureFeedback: f.prematureFeedback, skillTested: f.skillTested },
        ])
      )
    : undefined

  // 8. Convert optional strings
  const optimalSequence = raw.optimalSequence.length > 0 ? raw.optimalSequence : undefined

  const scenario: Scenario = {
    id: raw.id,
    title: raw.title,
    subtitle: raw.subtitle,
    narrative: raw.narrative,
    difficulty: raw.difficulty,
    category: raw.category,
    estimatedMinutes: raw.estimatedMinutes,
    objectives: raw.objectives,
    stages: raw.stages,
    nodes,
    edges,
    actions,
    artifacts: raw.artifacts,
    attackerEvents,
    initialChat,
    actionEffects,
    scope: raw.scope || undefined,
    criticalNodeId: raw.criticalNodeId || undefined,
    optimalSequence,
    actionFeedback,
  }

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
9. document-findings must include { "type": "game-over", "reason": "success" }
10. For unused fields in effects, use empty string "" or 0 — NEVER null or undefined
11. For chat-type effects, fill chatRole, chatText, chatTimestamp; other effects use "" for chat fields`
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
