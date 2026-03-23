/**
 * Scenario Parser
 *
 * Parses and validates LLM JSON responses into a Scenario object.
 * Follows the same pattern as lib/llm/response-parser.ts.
 */

import { z } from "zod"
import type { Scenario, ActionId, Effect } from "@/types/simulation"

// ─── Zod Schemas ──────────────────────────────────────────────────────────────

const nodekindSchema = z.enum(["attacker", "identity", "compute", "role", "data", "unknown"])
const nodeStateSchema = z.enum(["hidden", "unknown", "suspicious", "compromised", "contained", "safe"])
const edgeKindSchema = z.enum(["credential-leak", "assume-role", "lateral-movement", "trust-exploit", "api-call"])
const edgeStateSchema = z.enum(["hidden", "discovered", "active", "blocked"])
const actionIdSchema = z.enum([
  "inspect-identity",
  "show-cloudtrail",
  "trace-attack-path",
  "inspect-node-ec2",
  "review-trust-policy",
  "show-blast-radius",
  "disable-access-key",
  "revoke-session",
  "isolate-node-ec2",
  "restrict-trust-policy",
  "status",
])
const actionStateSchema = z.enum(["available", "recommended", "locked", "executed"])
const stageIdSchema = z.enum(["alert", "investigation", "discovery", "containment", "debrief"])
const artifactKindSchema = z.enum(["cloudtrail", "trust-policy", "timeline", "terminal-output"])
const chatRoleSchema = z.enum(["security-lead", "iam-team", "cloud-ops", "threat-intel"])

const chatMessageSchema = z.object({
  role: chatRoleSchema,
  text: z.string().min(1),
  timestamp: z.string().min(1),
  highlight: z.array(z.string()).optional(),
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
  sublabel: z.string().optional(),
  state: nodeStateSchema,
  icon: z.string().min(1),
  metadata: z.record(z.coerce.string()).optional(),
})

const simEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  kind: edgeKindSchema,
  label: z.string().optional(),
  state: edgeStateSchema,
})

const gameActionSchema = z.object({
  id: actionIdSchema,
  label: z.string().min(1),
  description: z.string().min(1),
  state: actionStateSchema,
})

const artifactSchema = z.object({
  id: z.string().min(1),
  kind: artifactKindSchema,
  title: z.string().min(1),
  content: z.string().min(1),
  visibleOnStart: z.boolean(),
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
  triggerIfStageIs: stageIdSchema.optional(),
  effects: z.array(effectSchema).min(1),
})

const actionEffectsSchema = z.record(actionIdSchema, z.array(effectSchema))

const scenarioSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(100),
  subtitle: z.string().min(1),
  narrative: z.string().min(50),
  difficulty: z.enum(["easy", "medium", "hard"]),
  category: z.string().min(1),
  estimatedMinutes: z.string().min(1),
  scope: z.string().optional(),
  criticalNodeId: z.string().optional(),
  objectives: z.array(z.string().min(1)).min(1),
  stages: z.array(stageSchema).min(5).max(5),
  nodes: z.array(simNodeSchema).min(2),
  edges: z.array(simEdgeSchema).min(1),
  actions: z.array(gameActionSchema).min(1),
  artifacts: z.array(artifactSchema).min(1),
  attackerEvents: z.array(attackerEventSchema).min(1),
  initialChat: z.array(chatMessageSchema).min(1),
  actionEffects: actionEffectsSchema,
})

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Parse and validate raw LLM JSON response into a Scenario.
 * Throws if the response is malformed or fails validation.
 *
 * @param response - Raw string from the LLM (may contain markdown fences)
 * @returns Validated Scenario object
 */
export async function parseScenarioResponse(response: string): Promise<Scenario> {
  const jsonString = extractJSON(response)

  let parsed: unknown
  try {
    parsed = JSON.parse(jsonString)
  } catch {
    throw new Error("LLM response is not valid JSON")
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
 *
 * @param error - Error message from the failed parse attempt
 * @returns Prompt string to append to the conversation for retry
 */
export function generateScenarioRetryPrompt(error: string): string {
  return `The previous response had validation errors: ${error}

Please regenerate the scenario ensuring:
1. All required fields are present (id, title, subtitle, narrative, stages, nodes, edges, actions, artifacts, attackerEvents, initialChat, actionEffects)
2. "stages" has exactly 5 entries covering: alert, investigation, discovery, containment, debrief
3. "actions" includes all 11 ActionIds from the catalog
4. "actionEffects" has an entry for every ActionId
5. All nodeId and edgeId values inside actionEffects match the ids defined in "nodes" and "edges"
6. All enum values match the allowed values exactly (no typos)
7. The response is a single valid JSON object with no markdown or extra text
8. Progressive revelation rules: nodes start "hidden" (entry point only: "unknown"), edges start "hidden", max 2 actions "available", initialChat has at most 2 messages`
}

// ─── Progressive Revelation Normalization ────────────────────────────────────

/**
 * Enforce progressive revelation regardless of what the LLM generated.
 * This is a safety net: even if the LLM ignores prompt instructions,
 * the scenario will always start with a single visible entry point.
 */
function normalizeForProgressiveReveal(scenario: Scenario): Scenario {
  // Find entry point: prefer "attacker" kind, otherwise first node with no incoming edges
  const targetedNodeIds = new Set(scenario.edges.map((e) => e.target))
  const entryNode =
    scenario.nodes.find((n) => n.kind === "attacker") ??
    scenario.nodes.find((n) => !targetedNodeIds.has(n.id)) ??
    scenario.nodes[0]

  // Normalize nodes: only entry point is visible ("unknown"), all others hidden
  const nodes = scenario.nodes.map((n) => {
    if (n.id === entryNode?.id) {
      // Entry point should be unknown or suspicious (never already compromised at start)
      const safeState = n.state === "hidden" ? "unknown" : n.state === "compromised" ? "suspicious" : n.state
      return { ...n, state: safeState as typeof n.state }
    }
    return { ...n, state: "hidden" as const }
  })

  // Normalize edges: all start hidden
  const edges = scenario.edges.map((e) => ({ ...e, state: "hidden" as const }))

  // Normalize actions: cap "available" to first 2 (lock the rest)
  let availableCount = 0
  const MAX_AVAILABLE = 2
  const actions = scenario.actions.map((a) => {
    if (a.state === "executed" || a.state === "locked") return a
    if (availableCount < MAX_AVAILABLE && (a.state === "available" || a.state === "recommended")) {
      availableCount++
      return a
    }
    return { ...a, state: "locked" as const }
  })

  // Normalize initialChat: max 2 messages
  const initialChat = scenario.initialChat.slice(0, 2)

  // Normalize artifacts: none visible on start (revealed via actions)
  const artifacts = scenario.artifacts.map((a) => ({ ...a, visibleOnStart: false }))

  return { ...scenario, nodes, edges, actions, initialChat, artifacts }
}

// ─── Gameplay correctness patches ────────────────────────────────────────────

/**
 * Standard unlock predecessors: for each ActionId, which actions should unlock it.
 * Used to patch missing unlock-action effects when the LLM omits them.
 */
const STANDARD_UNLOCKERS: Partial<Record<ActionId, ActionId[]>> = {
  "trace-attack-path":    ["inspect-identity", "show-cloudtrail"],
  "inspect-node-ec2":     ["inspect-identity", "trace-attack-path"],
  "review-trust-policy":  ["trace-attack-path", "inspect-node-ec2"],
  "show-blast-radius":    ["inspect-node-ec2", "review-trust-policy"],
  "revoke-session":       ["show-blast-radius"],
  "disable-access-key":   ["show-blast-radius"],
  "isolate-node-ec2":     ["show-blast-radius", "disable-access-key"],
  "restrict-trust-policy":["revoke-session", "disable-access-key", "isolate-node-ec2"],
}

// Standard action order — used to process unreachable actions in topological order
const ACTION_CHAIN_ORDER: ActionId[] = [
  "inspect-identity",
  "show-cloudtrail",
  "trace-attack-path",
  "inspect-node-ec2",
  "review-trust-policy",
  "show-blast-radius",
  "revoke-session",
  "disable-access-key",
  "isolate-node-ec2",
  "restrict-trust-policy",
  "status",
]

/**
 * Patch missing unlock-action effects so no locked action is permanently unreachable.
 *
 * When the LLM omits `unlock-action` effects for one or more locked actions,
 * those actions can never be executed and the game gets stuck.
 * This function detects unreachable locked actions and injects the missing
 * unlock effects into the logical predecessor action's effect list.
 * Actions are processed in chain order so that patching a predecessor
 * immediately makes it available as a parent for subsequent actions.
 */
function patchUnlockChain(scenario: Scenario): Scenario {
  // Build the set of action IDs that are currently reachable
  const reachable = new Set<ActionId>()
  const scenarioActionIds = new Set(scenario.actions.map((a) => a.id))

  // Seed: actions that start as available or recommended
  for (const action of scenario.actions) {
    if (action.state === "available" || action.state === "recommended") {
      reachable.add(action.id)
    }
  }

  // Seed: actions that are unlocked by existing actionEffects
  const patchedEffects: Record<string, Effect[]> = { ...scenario.actionEffects }
  for (const effects of Object.values(patchedEffects)) {
    for (const effect of effects) {
      if (effect.type === "unlock-action") {
        reachable.add(effect.actionId)
      }
    }
  }

  // Identify locked actions with no path to being unlocked, sorted by chain order
  // (topological ordering ensures ancestors are patched before descendants)
  const unreachable = ACTION_CHAIN_ORDER.filter(
    (id) =>
      scenarioActionIds.has(id) &&
      !reachable.has(id) &&
      scenario.actions.find((a) => a.id === id)?.state === "locked"
  )

  if (unreachable.length === 0) return scenario

  for (const actionId of unreachable) {
    const candidates = STANDARD_UNLOCKERS[actionId] ?? []

    // Prefer a reachable candidate first (already has a path from start),
    // then fall back to any candidate present in this scenario
    const parent =
      candidates.find((c) => reachable.has(c) && scenarioActionIds.has(c)) ??
      candidates.find((c) => scenarioActionIds.has(c)) ??
      (scenarioActionIds.size > 0 ? Array.from(scenarioActionIds)[0] : undefined)

    if (!parent) continue

    // Inject unlock-action effect into the parent's effect list
    const parentEffects: Effect[] = [...(patchedEffects[parent] ?? [])]
    const alreadyUnlocks = parentEffects.some(
      (e) => e.type === "unlock-action" && e.actionId === actionId
    )
    if (!alreadyUnlocks) {
      parentEffects.push({ type: "unlock-action", actionId })
      patchedEffects[parent] = parentEffects
    }

    // Mark as reachable so subsequent iterations can use this as a parent
    reachable.add(actionId)
  }

  return { ...scenario, actionEffects: patchedEffects as Scenario["actionEffects"] }
}

/**
 * Ensure the scenario has at least one game-over: success condition.
 *
 * The LLM sometimes omits `{ type: "game-over", reason: "success" }` from the
 * final containment action. Without it the player can execute every action but
 * never reach the debrief screen (win state).
 * This function checks for a success game-over and injects it into
 * `restrict-trust-policy` if none exists.
 */
function patchGameOver(scenario: Scenario): Scenario {
  const hasSuccessGameOver = Object.values(scenario.actionEffects).some((effects) =>
    effects.some((e) => e.type === "game-over" && e.reason === "success")
  )

  if (hasSuccessGameOver) return scenario

  // Inject into restrict-trust-policy (final containment action)
  const target: ActionId = "restrict-trust-policy"
  const existing: Effect[] = [...(scenario.actionEffects[target] ?? [])]
  const patchedEffects = {
    ...scenario.actionEffects,
    [target]: [...existing, { type: "game-over" as const, reason: "success" }],
  }

  return { ...scenario, actionEffects: patchedEffects }
}

// ─── Private helpers ──────────────────────────────────────────────────────────

function extractJSON(response: string): string {
  let cleaned = response.trim()

  // Strip markdown code fences
  cleaned = cleaned.replace(/^```json\s*/i, "")
  cleaned = cleaned.replace(/^```\s*/, "")
  cleaned = cleaned.replace(/\s*```$/, "")
  cleaned = cleaned.trim()

  // Extract outermost JSON object
  const match = cleaned.match(/\{[\s\S]*\}/)
  if (match) {
    return match[0]
  }

  return cleaned
}
