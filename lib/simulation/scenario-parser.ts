/**
 * Scenario Parser
 *
 * Parses and validates LLM JSON responses into a Scenario object.
 * Follows the same pattern as lib/llm/response-parser.ts.
 */

import { z } from "zod"
import type { Scenario } from "@/types/simulation"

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
  metadata: z.record(z.string()).optional(),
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

  return result.data as Scenario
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
7. The response is a single valid JSON object with no markdown or extra text`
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
