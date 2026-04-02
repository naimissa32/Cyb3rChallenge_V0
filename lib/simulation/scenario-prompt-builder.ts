/**
 * Scenario Prompt Builder
 *
 * Constructs the LLM prompt for dynamic simulation scenario generation.
 * Follows the same pattern as lib/llm/prompt-builder.ts.
 */

import type { ValidatedInformation } from "@/types/research"
import type { ScenarioGenerationInput } from "@/types/simulation"

/**
 * Build the full prompt for scenario generation.
 *
 * @param input - User-provided generation parameters
 * @param research - Validated threat intelligence from the research phase
 * @returns Complete prompt string to send to the LLM
 */
export function buildScenarioPrompt(
  input: ScenarioGenerationInput,
  research: ValidatedInformation
): string {
  const systemSection = buildSystemSection()
  const catalogSection = buildCatalogSection()
  const researchSection = buildResearchSection(research)
  const userRequestSection = buildUserRequestSection(input)
  const schemaSection = buildSchemaSection()

  return `${systemSection}

${catalogSection}

${researchSection}

${userRequestSection}

${schemaSection}`
}

// ─── Private builders ─────────────────────────────────────────────────────────

function buildSystemSection(): string {
  return `You are a Senior Incident Response Specialist and cybersecurity educator creating immersive security training simulations.

LANGUAGE: All text content (chat messages, labels, descriptions, narratives, objectives, stage labels) MUST be written in Spanish (Latin American Spanish). Technical terms (CVEs, IDs, commands, IP addresses, ARNs) stay in English. The scenario id, node ids, edge ids stay in kebab-case English.

SECURITY LEAD VOICE — mandatory guidelines:
The Security Lead never panics and never shouts. Speaks like someone who has seen this before — calm, precise, direct. Each message has three internal parts the player doesn't see explicitly but feels:
1. Synthesis: Interprets what the teams reported (does not repeat — interprets). "Cloud Ops detectó actividad en el pod, IAM confirma que las credenciales están activas. Esto no es un falso positivo."
2. Threat assessment: One sentence about where the attacker stands right now. "El atacante ya tiene acceso al metadata service. Tiene credenciales válidas por 45 minutos más."
3. Directive: What the player must do next. Concrete, no ambiguity. "Antes de revocar cualquier cosa, necesito el mapa completo del path de ataque."
The Lead NEVER gives the correct command. Can mention the type of action but never the exact syntax.
Lead messages get shorter as the scenario progresses (more urgency = fewer words).
After a CORRECT command: Lead responds in one brief sentence confirming what was found. Fast. No long explanation.
After a WRONG command: Lead sends a short redirect in one line. Almost no delay in the narrative. "Buen instinto, pero no es lo que necesitamos ahora."

TEAM ROLES:
- Cloud Ops: technical and descriptive — reports facts about pods, instances, namespaces, runtime logs. Tone: neutral technical.
- IAM Team: more urgent than Cloud Ops — they understand blast radius. Reports on roles, credentials, trust policies, active sessions.
- Threat Intel: most alarming — has the full picture. Reports on techniques, CVEs, IOCs, where the attack is heading.

NARRATIVE RHYTHM:
- initialChat: Lead speaks first (1 message only). That's it — no team messages in initialChat.
- actionEffects: team messages arrive AFTER player actions. Cloud Ops first (if applicable), then IAM, then Threat Intel. Each in separate chat effects so they appear sequentially.
- After correct action: Lead confirms briefly (1 sentence).
- After wrong action: Lead redirects briefly (1 line).

NARRATIVE / BRIEFING — mandatory writing rules:
The "narrative" field is what the player reads before starting. It must:
1. Open with a concrete, time-stamped event already in progress ("Son las 14:32 UTC. Tu cluster de..."). No preamble.
2. Address the player in second person ("tu cluster", "tu equipo", "vas a tener que"). They are the analyst responding.
3. Describe what was detected and why it's dangerous — concisely. No technical lecture, just the threat.
4. Close with a single sentence that establishes the Security Lead dynamic: the Lead will contact them, guide them through each step, and relay what the other teams find. Example: "Tu Security Lead ya está coordinando con Cloud Ops, IAM y Threat Intel. Se va a poner en contacto con vos para trabajar juntos y resolver el caso."
5. Keep it to 3–4 short paragraphs. Urgency over completeness.
6. Never list objectives or steps in the narrative — those live in the "objectives" field.

Rules:
- Base the scenario on real attack techniques, CVEs, and threat intelligence provided below.
- Every node, edge, action, and artifact must be internally consistent — they must describe the same incident.
- Action effects must reflect the specific nodes and edges defined in this scenario (use the exact IDs you define).
- The narrative must feel like a real ongoing incident, not a textbook exercise.
- Difficulty calibration: easy → obvious clues, relaxed timers; hard → subtle indicators, tight timers.
- For Azure/GCP scenarios reuse the same ActionIds but customize label and description to fit the platform.`
}

function buildCatalogSection(): string {
  return `## Available ActionIds (fixed — do not invent new ones)
"inspect-identity" | "show-cloudtrail" | "trace-attack-path" | "inspect-node-ec2" |
"review-trust-policy" | "show-blast-radius" | "disable-access-key" | "revoke-session" |
"isolate-node-ec2" | "restrict-trust-policy" | "status"

## Available NodeKind values
"attacker" | "identity" | "compute" | "role" | "data" | "unknown"

## Available EdgeKind values
"credential-leak" | "assume-role" | "lateral-movement" | "trust-exploit" | "api-call"

## Available StageId values (use them in this order)
"alert" | "investigation" | "discovery" | "containment" | "debrief"

## Available ArtifactKind values
"cloudtrail" | "trust-policy" | "timeline" | "terminal-output"

## Available ChatRole values
"security-lead" | "iam-team" | "cloud-ops" | "threat-intel"

## Available NodeState values
"hidden" | "unknown" | "suspicious" | "compromised" | "contained" | "safe"

## Available EdgeState values
"hidden" | "discovered" | "active" | "blocked"

## Available ActionState values
"available" | "recommended" | "locked" | "executed"

## Effect types (used inside actionEffects and attackerEvents)
{ type: "node-state", nodeId: string, state: NodeState }
{ type: "edge-state", edgeId: string, state: EdgeState }
{ type: "score", delta: number }
{ type: "threat", delta: number }              // -2 to +2 per effect
{ type: "chat", message: { role: ChatRole, text: string, timestamp: "now", highlight?: string[] } }
{ type: "unlock-action", actionId: ActionId }
{ type: "lock-action", actionId: ActionId }
{ type: "recommend-action", actionId: ActionId }
{ type: "unlock-artifact", artifactId: string }
{ type: "advance-stage" }
{ type: "game-over", reason: string }          // reason "success" for win, descriptive text for loss`
}

function buildResearchSection(research: ValidatedInformation): string {
  const parts: string[] = []

  if (research.vulnerabilities.length > 0) {
    const cveList = research.vulnerabilities
      .slice(0, 5)
      .map(
        (v) =>
          `- ${v.cve} (${v.severity}, CVSS ${v.cvssScore}): ${v.title}\n  Vectors: ${v.attackVectors.slice(0, 3).join(", ")}\n  Systems: ${v.affectedSystems.slice(0, 3).join(", ")}`
      )
      .join("\n")
    parts.push(`## Threat Intelligence — CVEs\n${cveList}`)
  }

  if (research.attackStructure) {
    const as = research.attackStructure
    const chain = as.attackChain
      .slice(0, 5)
      .map((s) => `  Step ${s.step}: ${s.technique} — ${s.description}`)
      .join("\n")
    parts.push(
      `## Attack Structure\n- Initial Access: ${as.initialAccess}\n- MITRE Techniques: ${as.mitreTechniques.slice(0, 6).join(", ")}\n- Lateral Movement: ${as.lateralMovement.slice(0, 3).join(", ")}\n- Impact: ${as.impact.slice(0, 3).join(", ")}\n- Attack Chain:\n${chain}`
    )
  }

  if (research.resolution) {
    const mitigations = research.resolution.mitigations
      .slice(0, 3)
      .map((m) => `  - ${m.type}: ${m.description.substring(0, 120)}`)
      .join("\n")
    parts.push(`## Mitigations\n${mitigations}`)
  }

  if (research.context) {
    const ctx = research.context
    parts.push(
      `## Threat Intelligence Context\n### CVE / Vulnerability Research\n${ctx.rootCause.substring(0, 1200)}\n\n### Attack Techniques & Incidents\n${ctx.attackMechanism.substring(0, 1200)}\n\n### Business Impact\n${ctx.businessImpact.substring(0, 150)}`
    )
  }

  if (research.sources.length > 0) {
    parts.push(
      `## Sources\n${research.sources
        .slice(0, 8)
        .map((s) => `- ${s}`)
        .join("\n")}`
    )
  }

  return parts.join("\n\n")
}

function buildUserRequestSection(input: ScenarioGenerationInput): string {
  return `## Generation Request
Topic: ${input.topic}
Platform: ${input.platform ?? "AWS"}
Difficulty: ${input.difficulty ?? "medium"}
Category: ${input.category ?? "Cloud Security"}`
}

function buildSchemaSection(): string {
  return `## Output Instructions

Return a single valid JSON object that exactly matches the schema below. No markdown, no extra text.

The "actionEffects" field must cover every ActionId listed in the catalog above.
For ActionIds not relevant to this scenario, provide a minimal effect array with at least a chat message.
All nodeId and edgeId values inside actionEffects MUST match the ids you define in "nodes" and "edges".

## ⚠ CRITICAL — Progressive Revelation Rules (mandatory)

The simulation must feel like a LIVE investigation unfolding in real time. The player discovers the attack step by step.
Violating these rules breaks the gameplay experience.

### 1. Nodes — start hidden, reveal progressively
- ALL nodes must start as "hidden" EXCEPT the initial entry point.
- The initial entry point (first node the attacker used): state "unknown".
- ALL other nodes: state "hidden".
- Each investigation action (inspect-identity, trace-attack-path, inspect-node-ec2, etc.)
  MUST include node-state effects that transition 1-2 hidden nodes to "suspicious" or "compromised".
- Containment actions (revoke-session, disable-access-key, isolate-node-ec2, restrict-trust-policy)
  MUST include node-state effects that transition nodes to "contained".

### 2. Edges — start hidden, reveal progressively
- ALL edges must start as "hidden".
- Each investigation action that reveals connected nodes must also reveal their edges via edge-state effects.
- Active/lateral-movement edges: transition to "active" when revealed.
- Blocked edges: transition to "blocked" only after containment actions.

### 3. Actions — start locked, unlock progressively
- Only the FIRST 1-2 actions that make sense for the initial alert may start as "available".
  Good candidates: "inspect-identity" or "show-cloudtrail" (first steps in any investigation).
- ALL other actions must start as "locked".
- Each actionEffect MUST include "unlock-action" effects to unlock the next logical step.

MANDATORY unlock chain — every locked action must be reachable through this chain:
  inspect-identity  → unlock: trace-attack-path, inspect-node-ec2
  show-cloudtrail   → unlock: trace-attack-path (if not already unlocked)
  trace-attack-path → unlock: inspect-node-ec2, review-trust-policy
  inspect-node-ec2  → unlock: review-trust-policy, show-blast-radius
  review-trust-policy → unlock: show-blast-radius, restrict-trust-policy
  show-blast-radius → unlock: disable-access-key, revoke-session, isolate-node-ec2
  revoke-session    → unlock: restrict-trust-policy (if not already unlocked)
  disable-access-key → unlock: isolate-node-ec2 (if not already unlocked)
  isolate-node-ec2  → unlock: restrict-trust-policy (if not already unlocked)
  restrict-trust-policy → MUST include: { type: "game-over", reason: "success" }

⚠ CRITICAL: If an action is "locked" in the "actions" array, there MUST be at least one
other action whose actionEffects includes { type: "unlock-action", actionId: "<that-action>" }.
An action that can never be unlocked makes the game unwinnable.

### 4. initialChat — 1 or 2 messages only
- Include EXACTLY 1 or 2 messages in initialChat.
- These represent the initial alert: the first notification that something is wrong.
- Do NOT include analysis, conclusions, or follow-ups in initialChat.
- All other chat messages must live inside actionEffects, triggered by player actions.

### 5. attackerEvents — pressure, not spoilers
- Use attackerEvents to simulate the attacker progressing (e.g. escalating a node from "suspicious" to "compromised").
- Do NOT use attackerEvents to reveal all nodes upfront.
- Use them to create urgency after 60–120 seconds if the player hasn't acted.

JSON Schema:
{
  "id": "string (kebab-case, e.g. azure-vm-compromise)",
  "title": "string (max 60 chars)",
  "subtitle": "string (max 80 chars, technique description)",
  "narrative": "string (3-4 short paragraphs. Second person — address the player directly. Open with a time-stamped event already in progress. Describe what was detected and the threat. Close with a sentence establishing the Security Lead dynamic: 'Tu Security Lead ya está coordinando con los equipos. Se va a poner en contacto con vos para guiarte en cada paso.')",
  "difficulty": "easy" | "medium" | "hard",
  "category": "string (e.g. IAM · Cloud, Ransomware · Endpoint)",
  "estimatedMinutes": "string (e.g. 15–20)",
  "scope": "string (e.g. AWS us-east-1, Azure East US)",
  "criticalNodeId": "string (id of the node that triggers accelerated game-over if compromised)",
  "objectives": ["string", ...],  // 4-6 learning objectives
  "stages": [
    { "id": StageId, "label": "string", "objective": "string", "durationSeconds": number }
    // Must include all 5 stages: alert, investigation, discovery, containment, debrief
    // debrief must have durationSeconds: 0
  ],
  "nodes": [
    {
      "id": "string (kebab-case)",
      "kind": NodeKind,
      "label": "string",
      "sublabel": "string (optional technical identifier)",
      "state": NodeState,  // RULE: MUST be "hidden" for all nodes EXCEPT the initial entry point (use "unknown" for that one)
      "icon": "string (single emoji)",
      "metadata": { "key": "value" }  // 3-5 relevant technical attributes
    }
  ],
  "edges": [
    {
      "id": "string (kebab-case)",
      "source": "string (node id)",
      "target": "string (node id)",
      "kind": EdgeKind,
      "label": "string (optional)",
      "state": EdgeState  // RULE: MUST be "hidden" for ALL edges — revealed via actionEffects
    }
  ],
  "actions": [
    {
      "id": ActionId,
      "label": "string",
      "description": "string (what this action does in this scenario)",
      "state": ActionState  // RULE: only first 1-2 actions "available", ALL others MUST be "locked"
    }
    // Must include ALL 11 ActionIds from the catalog
  ],
  "artifacts": [
    {
      "id": "string (kebab-case)",
      "kind": ArtifactKind,
      "title": "string",
      "content": "string (realistic log/policy/timeline content)",
      "visibleOnStart": boolean
    }
  ],
  "attackerEvents": [
    {
      "id": "string",
      "triggerAfterSeconds": number,
      "triggerIfStageIs": StageId,  // optional
      "effects": Effect[]
    }
  ],
  "initialChat": [
    { "role": ChatRole, "text": "string", "timestamp": "string (HH:MM UTC)", "highlight": ["string"] }
  ],
  "actionEffects": {
    "inspect-identity": [
      { "type": "score", "delta": 80 },
      { "type": "node-state", "nodeId": "<entry-node-id>", "state": "suspicious" },
      { "type": "edge-state", "edgeId": "<first-edge-id>", "state": "discovered" },
      { "type": "unlock-action", "actionId": "trace-attack-path" },
      { "type": "unlock-action", "actionId": "inspect-node-ec2" },
      { "type": "recommend-action", "actionId": "trace-attack-path" },
      { "type": "chat", "message": { "role": "iam-team", "text": "...", "timestamp": "now" } }
    ],
    "show-cloudtrail": [
      { "type": "score", "delta": 40 },
      { "type": "unlock-action", "actionId": "trace-attack-path" },
      { "type": "chat", "message": { "role": "iam-team", "text": "...", "timestamp": "now" } }
    ],
    "trace-attack-path": [
      { "type": "score", "delta": 120 },
      { "type": "node-state", "nodeId": "<second-node-id>", "state": "compromised" },
      { "type": "edge-state", "edgeId": "<second-edge-id>", "state": "active" },
      { "type": "unlock-action", "actionId": "inspect-node-ec2" },
      { "type": "unlock-action", "actionId": "review-trust-policy" },
      { "type": "recommend-action", "actionId": "inspect-node-ec2" },
      { "type": "chat", "message": { "role": "security-lead", "text": "...", "timestamp": "now" } }
    ],
    "inspect-node-ec2": [
      { "type": "score", "delta": 100 },
      { "type": "node-state", "nodeId": "<third-node-id>", "state": "compromised" },
      { "type": "unlock-action", "actionId": "review-trust-policy" },
      { "type": "unlock-action", "actionId": "show-blast-radius" },
      { "type": "recommend-action", "actionId": "review-trust-policy" },
      { "type": "chat", "message": { "role": "cloud-ops", "text": "...", "timestamp": "now" } }
    ],
    "review-trust-policy": [
      { "type": "score", "delta": 150 },
      { "type": "unlock-action", "actionId": "show-blast-radius" },
      { "type": "unlock-action", "actionId": "restrict-trust-policy" },
      { "type": "recommend-action", "actionId": "show-blast-radius" },
      { "type": "chat", "message": { "role": "iam-team", "text": "...", "timestamp": "now" } }
    ],
    "show-blast-radius": [
      { "type": "score", "delta": 80 },
      { "type": "unlock-action", "actionId": "disable-access-key" },
      { "type": "unlock-action", "actionId": "revoke-session" },
      { "type": "unlock-action", "actionId": "isolate-node-ec2" },
      { "type": "recommend-action", "actionId": "revoke-session" },
      { "type": "chat", "message": { "role": "threat-intel", "text": "...", "timestamp": "now" } }
    ],
    "revoke-session": [
      { "type": "score", "delta": 100 },
      { "type": "threat", "delta": -1 },
      { "type": "node-state", "nodeId": "<target-node-id>", "state": "contained" },
      { "type": "recommend-action", "actionId": "disable-access-key" },
      { "type": "chat", "message": { "role": "iam-team", "text": "...", "timestamp": "now" } }
    ],
    "disable-access-key": [
      { "type": "score", "delta": 80 },
      { "type": "threat", "delta": -1 },
      { "type": "unlock-action", "actionId": "isolate-node-ec2" },
      { "type": "recommend-action", "actionId": "isolate-node-ec2" },
      { "type": "chat", "message": { "role": "security-lead", "text": "...", "timestamp": "now" } }
    ],
    "isolate-node-ec2": [
      { "type": "score", "delta": 100 },
      { "type": "threat", "delta": -1 },
      { "type": "node-state", "nodeId": "<compute-node-id>", "state": "contained" },
      { "type": "unlock-action", "actionId": "restrict-trust-policy" },
      { "type": "recommend-action", "actionId": "restrict-trust-policy" },
      { "type": "chat", "message": { "role": "cloud-ops", "text": "...", "timestamp": "now" } }
    ],
    "restrict-trust-policy": [
      { "type": "score", "delta": 200 },
      { "type": "threat", "delta": -2 },
      { "type": "node-state", "nodeId": "<role-node-id>", "state": "contained" },
      { "type": "edge-state", "edgeId": "<lateral-edge-id>", "state": "blocked" },
      { "type": "chat", "message": { "role": "security-lead", "text": "...", "timestamp": "now" } },
      { "type": "game-over", "reason": "success" }
    ],
    "status": [
      { "type": "chat", "message": { "role": "security-lead", "text": "...", "timestamp": "now" } }
    ]
  }
}

Replace <node-id> and <edge-id> placeholders with the ACTUAL ids you define in the "nodes" and "edges" arrays above.
Every node-state and edge-state effect MUST reference a real id from your nodes/edges arrays.`
}
