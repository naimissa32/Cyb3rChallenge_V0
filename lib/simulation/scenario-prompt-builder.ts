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
  return `You are a Senior Incident Response Specialist and cybersecurity educator.
Your task is to create immersive, technically accurate simulation scenarios for security training.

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
      `## Context\n- Root Cause: ${ctx.rootCause.substring(0, 250)}\n- Attack Mechanism: ${ctx.attackMechanism.substring(0, 250)}\n- Business Impact: ${ctx.businessImpact.substring(0, 150)}`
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

JSON Schema:
{
  "id": "string (kebab-case, e.g. azure-vm-compromise)",
  "title": "string (max 60 chars)",
  "subtitle": "string (max 80 chars, technique description)",
  "narrative": "string (2-3 paragraphs, immersive incident description)",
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
      "state": NodeState,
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
      "state": EdgeState
    }
  ],
  "actions": [
    {
      "id": ActionId,
      "label": "string",
      "description": "string (what this action does in this scenario)",
      "state": ActionState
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
    "inspect-identity": Effect[],
    "show-cloudtrail": Effect[],
    "trace-attack-path": Effect[],
    "inspect-node-ec2": Effect[],
    "review-trust-policy": Effect[],
    "show-blast-radius": Effect[],
    "disable-access-key": Effect[],
    "revoke-session": Effect[],
    "isolate-node-ec2": Effect[],
    "restrict-trust-policy": Effect[],
    "status": Effect[]
  }
}`
}
