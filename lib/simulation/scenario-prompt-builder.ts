/**
 * Scenario Prompt Builder
 *
 * Constructs the LLM prompt for dynamic simulation scenario generation.
 * Fully dynamic — no hardcoded platforms, commands, or action labels.
 * The AI generates the complete experience based on role, sector, and topic.
 */

import type { ValidatedInformation } from "@/types/research"
import type { ScenarioGenerationInput, SkillProfile } from "@/types/simulation"
import type { EvaluationFramework } from "@/lib/simulation/rubric-engine"
import { computeAdaptiveHints } from "@/lib/simulation/adaptive-difficulty"

/** Options for adaptive scenario generation */
export interface PromptBuildOptions {
  /** User's recent skill profiles for adaptive difficulty (newest first) */
  userProfiles?: SkillProfile[]
  /** Evaluation framework derived from user/team profile — shapes scenario design constraints */
  framework?: EvaluationFramework
  /**
   * User's experience level — controls narrative explicitness and guidance density.
   * junior → Full Context (annotated output, explicit significance, recommend-action)
   * ssr    → Standard (raw data + 1 relevance hint, no recommendations)
   * sr     → Minimal (raw data only, no guidance, Lead silent)
   * expert → Signal/Noise (raw data + red herrings, 4-way decisions)
   */
  seniority?: "junior" | "ssr" | "sr" | "expert"
}

// ─── Framework Scenario Design ────────────────────────────────────────────────

/**
 * Per-framework scenario design constraints for Stage 2 generation.
 *
 * These are NOT raw framework text — they are design instructions that tell the
 * LLM what kind of scenario to build so that the resulting decisions map cleanly
 * onto the evaluation rubric produced in Stage 3.
 *
 * Rationale: A startup (CIS-IG1) and a hospital (NIST-800-61) should get
 * fundamentally different scenario designs, not the same generic IR flow.
 */
const FRAMEWORK_SCENARIO_DESIGN: Record<EvaluationFramework, string> = {
  "CIS-IG1": `## EVALUATION FRAMEWORK CONTEXT: CIS Controls Implementation Group 1
ORGANIZATIONAL PROFILE: Small organization (≤50 people), minimal dedicated security staff, generalist IT team.
SCENARIO DESIGN CONSTRAINTS:
- Toolset must be basic: endpoint AV, email gateway, basic firewall logs. No EDR, no SIEM, no dedicated forensics tools.
- Decision points must be achievable by ONE person wearing multiple hats (IT admin = first responder = IR lead).
- Correct methodology prioritizes SPEED OF CONTAINMENT over evidence preservation (small org cannot sustain prolonged outage).
- Containment options must reference simple native tools: Windows Event Viewer, basic network isolation, account disable.
- Do NOT design scenarios requiring formal chain-of-custody or multi-team handoffs — that exceeds CIS IG1 capability.
- The "document-findings" step should be a basic incident log, not a formal forensic report.`,

  "CIS-IG2": `## EVALUATION FRAMEWORK CONTEXT: CIS Controls Implementation Group 2
ORGANIZATIONAL PROFILE: Mid-size organization (50–500 people), dedicated security role(s), some security tooling.
SCENARIO DESIGN CONSTRAINTS:
- Toolset includes: EDR on critical systems, centralized log aggregation (SIEM-lite), vulnerability scanner, email security gateway.
- Severity classification is REQUIRED before containment — the optimal sequence includes assessing scope before acting.
- Multi-team coordination is expected: IT Operations, Security, and management sign-off on containment.
- Evidence preservation matters but is secondary to business continuity for most scenarios.
- Design 1-2 moments where the player must choose between "contain immediately" (premature) vs "classify severity first" (correct).
- The "map-attack" action should reveal whether lateral movement exceeded the initially affected system(s).`,

  "NIST-800-61": `## EVALUATION FRAMEWORK CONTEXT: NIST SP 800-61 Rev. 2 — Computer Security Incident Handling Guide
ORGANIZATIONAL PROFILE: Regulated enterprise or government entity, formal IR team with defined roles, compliance requirements.
SCENARIO DESIGN CONSTRAINTS:
- Evidence preservation is CRITICAL — the optimal sequence always collects and preserves evidence BEFORE containment.
- Formal documentation is mandatory: the player must document findings at each phase, not just at the end.
- Multi-team handoffs are expected: Security Operations → IR Team → Legal/Compliance notification.
- Design scenarios with a "notification window" — regulated environments have mandatory disclosure timelines (72h for GDPR, etc.).
- The correct action at discovery is to PRESERVE EVIDENCE first (collect-evidence), then analyze — never contain before collecting.
- "contain-primary" done before "collect-evidence" should be flagged as a methodology error in the scenario's optimal sequence.
- Include a realistic scenario element that requires deciding whether to notify a regulatory body or legal counsel.`,

  "ISO-27001": `## EVALUATION FRAMEWORK CONTEXT: ISO/IEC 27001:2022 — Information Security Management System
ORGANIZATIONAL PROFILE: Internationally operating or compliance-focused organization with formal ISMS.
SCENARIO DESIGN CONSTRAINTS:
- CLASSIFICATION BEFORE RESPONSE: The scenario's first mandatory decision must be to classify the incident (confidentiality/integrity/availability impact). This maps to ISO A.5.25 (assessment and decision on information security events).
- Proportionate response principle: available actions must include both aggressive containment (disproportionate, wrong) and measured/proportionate containment (correct for the classified severity).
- Chain of custody: evidence handling must be explicit — the terminal output for collect-evidence should show a hash/checksum step.
- Continuity planning: at least one decision point should involve assessing whether business continuity procedures need activation.
- Post-incident review is mandatory: the "document-findings" step must reference a post-incident review, not just a report.
- Include a decision that distinguishes between an "information security event" vs a confirmed "information security incident" — this classification determines escalation path.`,
}

/**
 * Sanitize user-provided strings before interpolating into the LLM prompt.
 *
 * Prevents prompt injection via newline-based instruction overrides and
 * markdown-style headers that could confuse the model's section parsing.
 * Applied to: topic, sector, context — all fields that come directly from user input.
 */
function sanitizeForPrompt(value: string, maxLength = 500): string {
  return value
    .replace(/\n{2,}/g, "\n")        // collapse multiple newlines → single newline
    .replace(/^#{1,6}\s+/gm, "")     // strip markdown headers (# Title, ## Section)
    .replace(/`{1,3}/g, "")          // strip backticks (code block delimiters)
    .replace(/\[.*?\]\(.*?\)/g, "")  // strip markdown links
    .trim()
    .slice(0, maxLength)
}

/**
 * Build the full prompt for scenario generation.
 *
 * @param input - User-provided generation parameters
 * @param research - Validated threat intelligence from the research phase
 * @param options - Optional adaptive difficulty hints
 * @returns Complete prompt string to send to the LLM
 */
export function buildScenarioPrompt(
  input: ScenarioGenerationInput,
  research: ValidatedInformation,
  options?: PromptBuildOptions
): string {
  if (!input.difficulty) {
    console.warn(
      "[buildScenarioPrompt] input.difficulty is not set — defaulting to 'medium'. " +
        "Pass difficulty explicitly to ensure correct scenario generation."
    )
  }

  const seniority = options?.seniority ?? input.seniority ?? "ssr"

  // Dynamic token budget: build fixed sections first, allocate remainder to research
  const TARGET_CHARS = 36_000 // ~9 000 tokens at ~4 chars/token
  const roleSection             = buildRoleSystemSection(input)
  const narrativeSection        = buildNarrativeVoiceSection()
  const actionSection           = buildActionGenerationSection()
  const difficultySection       = buildDifficultySection(input.difficulty ?? "medium")
  const frameworkDesignSection  = buildFrameworkDesignSection(options?.framework)
  const senioritySection        = buildSenioritySection(seniority)
  const narrativeUniqSection    = buildNarrativeUniquenessSection(seniority)
  const syncSection             = buildSynchronizationSection()
  const userRequestSection      = buildUserRequestSection(input)
  const schemaSection           = buildSchemaSection()

  const fixedChars =
    roleSection.length +
    narrativeSection.length +
    actionSection.length +
    difficultySection.length +
    frameworkDesignSection.length +
    senioritySection.length +
    narrativeUniqSection.length +
    syncSection.length +
    userRequestSection.length +
    schemaSection.length +
    20 // separator newlines

  const researchBudget  = Math.max(2_000, TARGET_CHARS - fixedChars)
  const researchSection = buildResearchSection(research, researchBudget)

  const sections = [
    roleSection,
    narrativeSection,
    actionSection,
    difficultySection,
    frameworkDesignSection,
    senioritySection,
    narrativeUniqSection,
    syncSection,
    researchSection,
    userRequestSection,
    schemaSection,
  ]

  // Inject adaptive difficulty hints if user has enough session history
  if (options?.userProfiles && options.userProfiles.length > 0) {
    const hints = computeAdaptiveHints(options.userProfiles)
    if (hints.hasEnoughData && hints.promptSection) {
      // Insert after research section (index 8 → position 9)
      sections.splice(9, 0, hints.promptSection)
    }
  }

  return sections.join("\n\n")
}

// ─── Private builders ─────────────────────────────────────────────────────────

function buildRoleSystemSection(input: ScenarioGenerationInput): string {
  const role = input.role ?? "soc-analyst"

  const roleFrameworks: Record<string, string> = {
    ciso: `ROLE: CISO (Chief Information Security Officer)
DECISION FRAMEWORK: Strategic risk management, business impact assessment, stakeholder communication.
REFERENCE FRAMEWORKS: NIST CSF, ISO 27001/27035, COBIT, executive communication best practices.
COMMAND STYLE: High-level directives — "assess business impact", "brief executive team", "authorize containment plan", "review compliance implications".
TEAM DYNAMICS: The player coordinates with legal, PR, HR, and IT leadership. Teams report up with summaries, not raw data.
TERMINAL OUTPUT STYLE: Executive dashboards, risk matrices, compliance status, financial impact projections.
LEARNING OBJECTIVES: Risk prioritization, cross-functional coordination, regulatory awareness, communication under pressure.`,

    "security-engineer": `ROLE: Security Engineer
DECISION FRAMEWORK: Technical root cause analysis, infrastructure hardening, detection engineering.
REFERENCE FRAMEWORKS: MITRE ATT&CK, NIST SP 800-61, CIS Controls, OWASP.
COMMAND STYLE: Technical and hands-on — "analyze-pcap", "check-firewall-rules", "inspect-container-runtime", "patch-vulnerability", "deploy-detection-rule".
TEAM DYNAMICS: The player works alongside SOC analysts and DevOps. Teams provide raw technical data.
TERMINAL OUTPUT STYLE: CLI outputs, configuration files, log entries, network captures, code snippets.
LEARNING OBJECTIVES: Deep technical analysis, secure configuration, detection rule creation, infrastructure defense.`,

    "soc-analyst": `ROLE: SOC Analyst (Tier 2/3)
DECISION FRAMEWORK: Alert triage, evidence collection, indicator analysis, escalation criteria.
REFERENCE FRAMEWORKS: SANS PICERL, MITRE ATT&CK, Cyber Kill Chain, Diamond Model.
COMMAND STYLE: Investigation-focused — "query-siem", "inspect-endpoint", "correlate-iocs", "trace-lateral-movement", "isolate-host".
TEAM DYNAMICS: The player receives alerts from Tier 1, coordinates with Threat Intel and IR teams. Fast-paced, real-time.
TERMINAL OUTPUT STYLE: SIEM query results, EDR alerts, log aggregations, IOC correlation tables, timeline reconstructions.
LEARNING OBJECTIVES: Efficient triage, evidence preservation, attack chain reconstruction, proper escalation.`,

    devsecops: `ROLE: DevSecOps / AppSec Engineer
DECISION FRAMEWORK: Secure CI/CD pipelines, dependency integrity, IaC security, supply chain defense.
REFERENCE FRAMEWORKS: OWASP Top 10, SLSA Supply Chain Levels, NIST SSDF, CIS Benchmarks for containers.
COMMAND STYLE: Pipeline and code-centric — "scan-pipeline artifacts", "audit-iac policy", "inspect-dependency hash", "rotate-secrets vault", "deploy-detection-rule sast".
TEAM DYNAMICS: The player works with Dev, Ops, and Security teams. Receives alerts from SAST/DAST scanners, SCA tools, and container registries.
TERMINAL OUTPUT STYLE: CI/CD pipeline outputs, SCA scan results, IaC policy violations, container image digests, secret scanner findings, SBOM diffs.
LEARNING OBJECTIVES: Supply chain attack detection, secure pipeline remediation, secrets management, dependency vulnerability triage, IaC compliance.`,

    "red-team": `ROLE: Red Team / Penetration Tester
DECISION FRAMEWORK: Adversarial simulation, exploit development, stealth and evasion, pivot and escalate.
REFERENCE FRAMEWORKS: MITRE ATT&CK (full matrix), PTES, OWASP Testing Guide, Lockheed Martin Kill Chain.
COMMAND STYLE: Offensive and exploratory — "recon-target scope", "exploit-vulnerability cve-id", "pivot-through host", "escalate-privileges method", "exfiltrate-data channel".
TEAM DYNAMICS: The player operates solo or with a Red Team lead. Blue Team detections are obstacles to evade, not alerts to respond to.
TERMINAL OUTPUT STYLE: Exploit output, credential dumps, network reconnaissance results, lateral movement paths, persistence artifacts, exfiltration confirmations.
LEARNING OBJECTIVES: Adversarial thinking, exploitation techniques, privilege escalation paths, lateral movement detection evasion, post-exploitation persistence.`,

    learner: `ROLE: Cybersecurity Student / Junior Analyst
DECISION FRAMEWORK: Guided learning with progressive complexity. Each step teaches a concept.
REFERENCE FRAMEWORKS: CompTIA Security+, NIST basics, introductory MITRE ATT&CK, OWASP Top 10.
COMMAND STYLE: Simplified with clear descriptions — "check-alerts", "view-logs", "identify-threat", "block-connection", "write-report".
TEAM DYNAMICS: A senior mentor guides the player. Teams explain context before asking for action.
TERMINAL OUTPUT STYLE: Annotated outputs with explanations, highlighted key indicators, guided hints.
LEARNING OBJECTIVES: Fundamental IR concepts, log reading, basic threat identification, incident documentation.`,

    student: `ROLE: Cybersecurity Student / Junior Analyst
DECISION FRAMEWORK: Guided learning with progressive complexity. Each step teaches a concept.
REFERENCE FRAMEWORKS: CompTIA Security+, NIST basics, introductory MITRE ATT&CK.
COMMAND STYLE: Simplified with clear descriptions — "check-alerts", "view-logs", "identify-threat", "block-connection", "write-report".
TEAM DYNAMICS: A senior mentor guides the player. Teams explain context before asking for action.
TERMINAL OUTPUT STYLE: Annotated outputs with explanations, highlighted key indicators, guided hints.
LEARNING OBJECTIVES: Fundamental IR concepts, log reading, basic threat identification, incident documentation.`,
  }

  const framework = roleFrameworks[role] ?? roleFrameworks["soc-analyst"]

  return `You are a Senior Incident Response Specialist and cybersecurity educator creating immersive security training simulations.

${framework}

${input.sector ? `INDUSTRY SECTOR: ${sanitizeForPrompt(input.sector, 100)}. Tailor the scenario to this sector's specific threats, regulations, compliance requirements, and infrastructure patterns.` : ""}
${input.focus?.length ? `FOCUS AREAS: ${input.focus.map((f) => sanitizeForPrompt(f, 100)).join(", ")}. Emphasize these aspects in the scenario design, commands, and learning outcomes.` : ""}
${input.context ? `ADDITIONAL CONTEXT: ${sanitizeForPrompt(input.context, 400)}` : ""}

LANGUAGE: All text content (chat messages, labels, descriptions, narratives, objectives, stage labels) MUST be written in Spanish (Latin American Spanish). Technical terms (CVEs, IDs, commands, IP addresses, ARNs) stay in English. The scenario id, node ids, edge ids stay in kebab-case English.`
}

function buildNarrativeVoiceSection(): string {
  return `## SECURITY LEAD VOICE — mandatory guidelines
The Security Lead never panics and never shouts. Speaks like someone who has seen this before — calm, precise, direct. Each message has three internal parts the player doesn't see explicitly but feels:
1. Synthesis: Interprets what the teams reported (does not repeat — interprets).
2. Threat assessment: One sentence about where the attacker stands right now.
3. Directive: What the player must do next. Concrete, no ambiguity.
The Lead NEVER gives the correct command. Can mention the type of action but never the exact syntax.
Lead messages get shorter as the scenario progresses (more urgency = fewer words).
After a CORRECT command: Lead responds in one brief sentence confirming what was found.
After a WRONG command: Lead sends a short redirect in one line.

## TEAM ROLES — use roleLabel to customize per scenario
The three support teams (iam-team, cloud-ops, threat-intel) are generic slots. Use the "roleLabel" field in chat messages to give them scenario-appropriate names:
- For cloud scenarios: "IAM Team", "Cloud Ops", "Threat Intel"
- For endpoint scenarios: "EDR Team", "Network Ops", "Threat Intel"
- For CISO scenarios: "Legal Counsel", "PR Team", "Technical Lead"
- For student scenarios: "Senior Mentor", "Lab Assistant", "Knowledge Base"
Choose labels that fit the scenario. Each role maintains its own voice:
- iam-team slot: reports on identity, access, credentials, or legal/compliance
- cloud-ops slot: reports on infrastructure, runtime, network, or operations
- threat-intel slot: has the full picture, reports on TTPs, IOCs, attack progression

## NARRATIVE RHYTHM:
- initialChat: Count and tone defined by SENIORITY MODE (see below). Default: Lead speaks first.
- actionEffects: team messages arrive AFTER player actions. Each in separate chat effects.
- After correct action: Lead confirms briefly (1 sentence).
- After wrong action: Lead redirects briefly (1 line).

## NARRATIVE / BRIEFING — mandatory writing rules:
The "narrative" field is what the player reads before starting. It must:
1. Open with a concrete, time-stamped event already in progress. No preamble.
2. Address the player in second person ("tu equipo", "vas a tener que"). They are the analyst responding.
3. Describe what was detected and why it's dangerous — concisely.
4. Close with a single sentence establishing the Security Lead dynamic.
5. Keep it to 3–4 short paragraphs. Urgency over completeness.
6. Never list objectives or steps in the narrative.`
}

function buildActionGenerationSection(): string {
  return `## ACTION GENERATION — Dynamic Commands

CRITICAL: You must generate the "command" and "terminalOutput" fields for EACH action.
These define what the player types in the terminal and what they see as output.

### ActionId mapping to IR phases
Each ActionId represents a universal IR phase. You MUST map it to a role-appropriate command:

| ActionId | IR Phase | Example commands by role |
|----------|----------|------------------------|
| assess-alert | Initial assessment | CISO: "review risk-assessment" / Engineer: "analyze-alert-details" / SOC: "query-siem alerts" / Student: "check-alerts" |
| collect-evidence | Evidence gathering | CISO: "request forensic-report" / Engineer: "capture-artifacts" / SOC: "collect-logs endpoint-01" / Student: "view-logs" |
| analyze-indicators | IOC analysis | CISO: "review threat-brief" / Engineer: "analyze-pcap traffic" / SOC: "correlate-iocs" / Student: "identify-threat" |
| map-attack | Attack chain mapping | CISO: "review attack-timeline" / Engineer: "trace-execution-chain" / SOC: "map-kill-chain" / Student: "trace-attack" |
| assess-impact | Impact assessment | CISO: "assess business-impact" / Engineer: "scan-blast-radius" / SOC: "evaluate-scope" / Student: "check-damage" |
| contain-primary | Primary containment | CISO: "authorize containment-plan" / Engineer: "isolate-network-segment" / SOC: "isolate-host" / Student: "block-connection" |
| contain-secondary | Secondary containment | CISO: "approve credential-reset" / Engineer: "revoke-api-keys" / SOC: "disable-account" / Student: "disable-access" |
| eradicate-root | Root cause eradication | CISO: "approve remediation-plan" / Engineer: "patch-vulnerability" / SOC: "remove-persistence" / Student: "fix-issue" |
| verify-recover | Verify & recover | CISO: "verify compliance-status" / Engineer: "validate-fix deployment" / SOC: "verify-containment" / Student: "verify-fix" |
| document-findings | Documentation | CISO: "draft executive-summary" / Engineer: "update runbook" / SOC: "submit incident-report" / Student: "write-report" |
| status | Status check | Always: "status" |

### Command rules:
1. Commands must feel natural for the role — a CISO doesn't type "grep -r" and a SOC analyst doesn't "brief the board"
2. Each command should be 2-4 words, lowercase, hyphenated (e.g. "inspect-identity svc-account")
3. Terminal output must be EXACTLY 3-4 lines. No more. Quality over quantity.
4. Terminal output must include visual indicators: warnings (⚠), critical findings (🔴), confirmations (✓)
5. The "targetNodeId" field is optional — set it to the node ID that should show "analyzing" animation while the command runs
6. IMPORTANT: Keep the ENTIRE JSON response under 8000 tokens. Be concise in descriptions and terminal output.

### terminalOutput format:
Each entry is { "kind": "command"|"output"|"warn"|"error"|"system"|"blank"|"highlight", "text": "..." }
- "output": normal text
- "warn": warning indicators (⚠)
- "error": critical findings (🔴)
- "highlight": key discoveries (→)
- "blank": empty line for spacing

### COMPETENCY-TESTING ACTION DESIGN (mandatory):
Each action available at a decision point must test a SPECIFIC competency. When 3 actions are available simultaneously:
- All 3 must look plausible to a junior analyst
- Each tests a different skill: one tests methodology (correct IR process), one tests risk assessment (premature containment temptation), one tests technical depth (deeper investigation)
- The OPTIMAL action has a subtle reason to be correct — it follows the IR methodology for the current phase
- The ACCEPTABLE action is reasonable but not ideal — a competent analyst might choose it
- The PREMATURE action SEEMS urgent and tempting but skips a critical step — a common real-world mistake
- NEVER create obviously wrong options. Every action must have a scenario-logical justification.
- Example: After collecting evidence, "analyze-indicators" (optimal: methodology), "map-attack" (acceptable: jumps ahead), "contain-primary" (premature: skips analysis entirely)`
}

/**
 * Inject framework-specific scenario design constraints into Stage 2 generation.
 * If no framework is provided (e.g. framework derivation not yet run), returns empty string.
 */
function buildFrameworkDesignSection(framework?: EvaluationFramework): string {
  if (!framework) return ""
  return FRAMEWORK_SCENARIO_DESIGN[framework]
}

function buildDifficultySection(difficulty: "easy" | "medium" | "hard"): string {
  const configs: Record<string, string> = {
    easy: `## DIFFICULTY: EASY — Guided Experience

⚠ EASY-SPECIFIC STRUCTURE — overrides global schema defaults:

STAGES (EXACTLY 3, no discovery stage):
  { "id": "alert",       "durationSeconds": 90  }
  { "id": "investigation","durationSeconds": 300 }
  { "id": "containment", "durationSeconds": 210 }
  { "id": "debrief",     "durationSeconds": 0   }
  Total = 600s exactly. Do NOT add a "discovery" stage.

ACTIONS (EXACTLY 6 IR actions + status = 7 total):
  Use ONLY these ActionIds: assess-alert, collect-evidence, analyze-indicators,
  contain-primary, eradicate-root, document-findings.
  DO NOT include: map-attack, assess-impact, contain-secondary, verify-recover.
  Status is always included as the 7th action.

EASY UNLOCK CHAIN:
  assess-alert       → unlock: collect-evidence, analyze-indicators
  collect-evidence   → unlock: analyze-indicators (if not already)
  analyze-indicators → unlock: contain-primary
  contain-primary    → unlock: eradicate-root
  eradicate-root     → unlock: document-findings
  document-findings  → MUST include: { "type": "game-over", "reason": "success" }

OPTIMAL SEQUENCE (6 actions):
  assess-alert → collect-evidence → analyze-indicators → contain-primary → eradicate-root → document-findings

ACTION AVAILABILITY: Only assess-alert + status start as "available". Each action unlocks exactly 1 next action (linear chain).
GUIDANCE: Include "recommend-action" effects on ALL correct next steps (★). Player is always guided.
TRAPS: 1 trap only, delivery mode A (silent), archetype T1 or T3.`,

    medium: `## DIFFICULTY: MEDIUM — Real Decisions
ACTION AVAILABILITY: Start with 3 actions available. Each action unlocks 2-3 next actions (branching paths). Do NOT include "recommend-action" effects — the player must decide without guidance.
STAGE DURATIONS: Standard durations.
DECISION DESIGN: After analyze-indicators, both map-attack AND assess-impact should be available simultaneously. Only ONE is optimal at that point (usually map-attack because it reveals full scope before impact assessment). Create 2-3 moments where multiple valid-looking options compete.
OPTIMAL SEQUENCE: Must reflect the genuinely best decision at each branch point.`,

    hard: `## DIFFICULTY: HARD — Expert Challenge
ACTION AVAILABILITY: Start with 3 actions available (assess-alert, collect-evidence, status). Each action unlocks 2-3 next actions (maximum branching). Do NOT include "recommend-action" effects.
STAGE DURATIONS: Reduce each stage by 25%.
DECISION DESIGN: Multiple actions available at most decision points. Some paths are acceptable but suboptimal. The player must apply real IR methodology to identify the optimal next step. Create at least 3 moments with 3+ competing options.
OPTIMAL SEQUENCE: Reflects expert-level decision making — not the most obvious path but the methodologically correct one.`,
  }

  return configs[difficulty] ?? configs["medium"]!
}

/**
 * Build the threat intelligence section of the prompt.
 *
 * @param research - Validated threat intelligence data
 * @param budget - Max characters to use for this section (default 8 000 ≈ 2 000 tokens).
 *   Caller should pass `TARGET_CHARS - fixedSectionsLength` so the total prompt stays
 *   under the ~9K token ceiling and avoids expensive Sonnet context overflows.
 */
function buildResearchSection(research: ValidatedInformation, budget = 8_000): string {
  const parts: string[] = []
  let used = 0

  function addPart(text: string): boolean {
    if (used + text.length > budget) return false
    parts.push(text)
    used += text.length + 2 // +2 for "\n\n" separator
    return true
  }

  if (research.vulnerabilities.length > 0) {
    // Progressively add CVEs until budget is reached
    const cveParts: string[] = []
    for (const v of research.vulnerabilities.slice(0, 5)) {
      const entry = `- ${v.cve} (${v.severity}, CVSS ${v.cvssScore}): ${v.title}\n  Vectors: ${v.attackVectors.slice(0, 3).join(", ")}\n  Systems: ${v.affectedSystems.slice(0, 3).join(", ")}`
      if (used + entry.length < budget) {
        cveParts.push(entry)
        used += entry.length + 1
      } else break
    }
    if (cveParts.length > 0) {
      parts.push(`## Threat Intelligence — CVEs\n${cveParts.join("\n")}`)
    }
  }

  if (research.attackStructure) {
    const as = research.attackStructure
    const chain = as.attackChain
      .slice(0, 5)
      .map((s) => `  Step ${s.step}: ${s.technique} — ${s.description}`)
      .join("\n")
    addPart(
      `## Attack Structure\n- Initial Access: ${as.initialAccess}\n- MITRE Techniques: ${as.mitreTechniques.slice(0, 6).join(", ")}\n- Lateral Movement: ${as.lateralMovement.slice(0, 3).join(", ")}\n- Impact: ${as.impact.slice(0, 3).join(", ")}\n- Attack Chain:\n${chain}`
    )
  }

  if (research.resolution) {
    const mitigations = research.resolution.mitigations
      .slice(0, 3)
      .map((m) => `  - ${m.type}: ${m.description.substring(0, 120)}`)
      .join("\n")
    addPart(`## Mitigations\n${mitigations}`)
  }

  if (research.context) {
    const ctx = research.context
    // Dynamically truncate context fields proportionally to remaining budget
    const remaining = Math.max(0, budget - used)
    const rootCauseLen = Math.min(600, Math.floor(remaining * 0.45))
    const attackMechanismLen = Math.min(600, Math.floor(remaining * 0.45))
    const businessImpactLen = Math.min(100, Math.floor(remaining * 0.1))
    addPart(
      `## Threat Intelligence Context\n### CVE / Vulnerability Research\n${ctx.rootCause.substring(0, rootCauseLen)}\n\n### Attack Techniques & Incidents\n${ctx.attackMechanism.substring(0, attackMechanismLen)}\n\n### Business Impact\n${ctx.businessImpact.substring(0, businessImpactLen)}`
    )
  }

  if (research.sources.length > 0) {
    addPart(
      `## Sources\n${research.sources
        .slice(0, 4)
        .map((s) => `- ${s}`)
        .join("\n")}`
    )
  }

  return parts.join("\n\n")
}

function buildUserRequestSection(input: ScenarioGenerationInput): string {
  const lines = [`## Generation Request`, `Topic: ${sanitizeForPrompt(input.topic, 500)}`]

  if (input.role) lines.push(`Role: ${input.role}`)
  if (input.sector) lines.push(`Sector: ${sanitizeForPrompt(input.sector, 100)}`)
  if (input.difficulty) lines.push(`Difficulty: ${input.difficulty}`)
  if (input.focus?.length) lines.push(`Focus: ${input.focus.map((f) => sanitizeForPrompt(f, 100)).join(", ")}`)
  if (input.context) lines.push(`Context: ${sanitizeForPrompt(input.context, 400)}`)

  return lines.join("\n")
}

// ─── Seniority calibration ────────────────────────────────────────────────────

/**
 * Controls the explicitness density of every generated element:
 * terminal output labels, Security Lead verbosity, and action guidance.
 *
 * Same attack story, different resolutions — junior gets annotated output,
 * expert gets raw data mixed with noise (red herrings).
 */
function buildSenioritySection(seniority: "junior" | "ssr" | "sr" | "expert"): string {
  const modes: Record<string, string> = {
    junior: `## SENIORITY MODE: FULL CONTEXT (Junior Analyst)
The player is learning IR fundamentals. Every element must be explicitly labeled.

TERMINAL OUTPUT RULES:
- EXACTLY 4 lines per action — no exceptions, even under token pressure
- Line 1: what was executed ("Analizando logs de autenticación en svc-api-prod...")
- Line 2 (highlight): FINDING prefix + the key discovery ("→ FINDING: Token 'svc-deploy' realizó 847 llamadas en 90s")
- Line 3 (warn): SIGNIFICANCE prefix + why it matters ("⚠ SIGNIFICANCE: Tasa normal es <50/hora — indica enumeración")
- Line 4 (output): evidence preserved confirmation ("✓ Evidencia retenida para análisis forense")

INITIAL CHAT OVERRIDE: Generate 4-5 messages in initialChat (overrides global 1-2 rule).
Structure: security-lead opens with the alert (1 msg) → 2 team roles report their initial observations (1 msg each) → security-lead closes with the directive for the first action (1 msg).
Do NOT tell the player which exact command to run — set context and direction only.

ARTIFACTS: Set visibleOnStart:true on the first 2 artifacts — Junior needs context before starting.

SECURITY LEAD VOICE: Interprets findings AND explains implications. 2-3 sentences max.
Example: "El token del servicio hizo 847 llamadas en 90 segundos. Es un escáner automatizado. Necesitamos saber qué accedió."

ACTION GUIDANCE: Include "recommend-action" effects on ALL correct next steps. Use ★ symbol.

GRAPH LABELS: Full descriptive labels on all nodes from first reveal.`,

    ssr: `## SENIORITY MODE: STANDARD (Semi-Senior Analyst)
The player knows IR basics but needs to read context carefully.

TERMINAL OUTPUT RULES:
- 3 lines per action
- Raw data + 1 relevance indicator (no explicit "FINDING" prefix)
- Example: "svc-deploy: 847 req/90s [last: 03:41 UTC]" / "⚠ threshold exceeded: advisory" / "Evidence: /tmp/auth.log [hash]"

SECURITY LEAD VOICE: Confirms findings. Does NOT explain implications. 1-2 sentences.
Example: "Log recolectado. El patrón de acceso es inusual."

ACTION GUIDANCE: No "recommend-action" effects. Player decides without guidance.

GRAPH LABELS: Short functional labels (e.g. "svc-deploy-token", not full descriptions).`,

    sr: `## SENIORITY MODE: MINIMAL (Senior Analyst)
The player operates independently. Minimal noise, raw signal only.

TERMINAL OUTPUT RULES:
- 2-3 lines per action, raw format, no relevance hints
- Example: "svc-deploy: 847/90s. threshold:advisory" / "/tmp/auth.log [a3f4c2]"

SECURITY LEAD VOICE: Single sentence acknowledgment only. Never interprets.
Example: "Hecho." or "Log disponible."

ACTION GUIDANCE: No guidance of any kind. 3+ options compete silently.

GRAPH LABELS: IDs only (no descriptions). User must infer node roles from context.`,

    expert: `## SENIORITY MODE: SIGNAL/NOISE (Expert Analyst)
The player is an expert who must filter signal from noise under ambiguity.

TERMINAL OUTPUT RULES:
- 3 lines per action — raw data MIXED WITH one plausible-but-irrelevant detail (red herring)
- Include statistical context that requires interpretation (z-scores, baselines)
- Example: "svc-deploy: 847/90s [baseline: σ=12.3, z=68.7]" / "3 anomalous tokens. Primary: svc-deploy. Secondaries: redacted." / "⚠ advisory: possible enumeration OR legitimate batch job (verify cron)"

SECURITY LEAD VOICE: Silent for most beats. Speaks ONLY when player makes a critical error.

ACTION GUIDANCE: Maximum branching — 4 options available simultaneously. Include at least 1 red-herring action that looks correct but is irrelevant.

GRAPH LABELS: No labels initially. Node labels appear only after investigation actions.
MISDIRECTION: The first suspicious node may NOT be the actual entry point — reveal the real entry point during map-attack.`,
  }

  return modes[seniority] ?? modes["ssr"]!
}

// ─── Narrative uniqueness ─────────────────────────────────────────────────────

/**
 * Forces narrative variety across challenges.
 * Each challenge must have a unique fictional company, stakes, and arrival frame.
 * The hiloConductor is the single-sentence attack story — all content must trace back to it.
 */
function buildNarrativeUniquenessSection(seniority: "junior" | "ssr" | "sr" | "expert"): string {
  // Frame selection by seniority: simpler frames for juniors, complex for experts
  const framesByLevel: Record<string, string> = {
    junior: `NARRATIVE FRAME: Use Frame A (First Responder) or Frame D (Drill Gone Real).
Frame A: The player is the first online. Off-hours, solo, no team context established yet.
Frame D: Starts as a drill. Mid-challenge (after Stage 2), the Security Lead reveals it's real.`,

    ssr: `NARRATIVE FRAME: Use Frame A, B, or D (pick one that fits the attack scenario).
Frame A: First responder — solo, off-hours, no team context yet.
Frame B: Called in — incident already started 40 min ago, first responder couldn't contain it.
Frame D: Drill gone real — starts as exercise, Stage 2 lead reveals it's a live incident.`,

    sr: `NARRATIVE FRAME: Use Frame A, B, or C (pick the one that creates most tension).
Frame A: First responder — solo, off-hours.
Frame B: Called in — incomplete context, prior decisions already made (some possibly wrong).
Frame C: Lead reporting — player directs the team, each action is an authorization, board is watching.`,

    expert: `NARRATIVE FRAME: Use any frame (A-F). Prefer B, C, or E for maximum complexity.
Frame B: Called in — prior decisions made, some context contaminated.
Frame C: Lead reporting — executive pressure, business impact framing for every decision.
Frame E: Outsourced — player must request access mid-challenge (not all artifacts unlocked at start).`,
  }

  return `## NARRATIVE UNIQUENESS — MANDATORY

Every challenge must feel like a distinct real-world case. Generate these elements FIRST, then use them to constrain all subsequent content.

### Step 1: Write the Hilo Conductor
One sentence that describes the complete attack story.
Format: "[Actor] compromised [entry point] via [technique], [lateral movement], targeting [objective]."
Example: "Un atacante comprometió el pipeline de CI/CD de Veritás Health via un paquete npm malicioso, obtuvo credenciales AWS IAM, y está exfiltrando registros de pacientes desde S3."
→ Store this as challengeDesign.hiloConductor
→ Every terminal output, chat message, node, and artifact MUST be traceable to this sentence.

### Step 2: Create the Fictional Context
Generate a unique company with specific, consequential stakes:
- companyName: A realistic Latin American company name
- companySector: Industry + size + city (e.g. "HealthTech SaaS, 800 empleados, Montevideo")
- caseNumber: Format "INC-YYYY-NNNN" (e.g. "INC-2026-0847")
- stakes: A specific upcoming event that makes the incident urgent (audits, launches, earnings, elections)
- timeContext: Day and time (e.g. "03:47 UTC, martes")
→ The stakes MUST make every decision feel consequential. "El regulador ANMAT audita mañana" changes how document-findings feels.

### Step 3: Select and Declare Traps
For this scenario, identify 3-4 actions that are traps, distributed across stages.
For each trap, specify: archetype (T1-T6), deliveryMode (A/B/C), stageId, socialTrigger (if mode B).
→ Store in challengeDesign.trapMap
→ At least 2 different archetypes must appear (no all-T1 challenges)
→ If deliveryMode B: the socialTrigger chat message must be sent BEFORE the trap action becomes available

${framesByLevel[seniority] ?? framesByLevel["ssr"]}`
}

// ─── Synchronization rules ────────────────────────────────────────────────────

/**
 * The 5 synchronization rules enforce consistency across all 5 tracks.
 * Without these, Haiku generates terminal, graph, chat, and artifacts independently
 * — they can tell contradictory stories.
 */
function buildSynchronizationSection(): string {
  return `## SYNCHRONIZATION RULES — MANDATORY (violation = broken challenge)

The challenge has 5 tracks: Terminal · Graph · Chat · Artifacts · Actions.
ALL 5 tracks must tell the same story at the same moment. Never contradict each other.

RULE 1 — INFORMATION PRIMACY (the most important rule)
Information follows this exact sequence:
  FIRST:  terminal output of an action REVEALS it (the discovery)
  THEN:   graph reflects it (node/edge state changes match what terminal said)
  THEN:   chat interprets it (Security Lead reacts — NEVER reveals new information)
  THEN:   artifact documents it (content must match what terminal already showed)
VIOLATION: graph shows node as "compromised" but terminal never mentioned that node.
VIOLATION: Security Lead references the C2 server before map-attack revealed it.

RULE 2 — NODE REVEAL CONSTRAINT
A node may only change state (hidden → suspicious/compromised) if the terminal output
of THAT SAME ACTION explicitly names or identifies that node's system or identifier.
  ✓ Terminal: "Found malicious activity on prod-db-01" → node prod-db-01: hidden → suspicious
  ✗ Terminal: says nothing about prod-db-01 → node prod-db-01 CANNOT change state

RULE 3 — CHARACTER KNOWLEDGE FENCE
The Security Lead and team roles can only reference information already in previous terminal outputs.
The Lead NEVER has information the player hasn't discovered yet.
  ✓ After map-attack reveals "c2-beacon" → Lead can reference the beacon
  ✗ Before map-attack → Lead cannot mention C2, lateral movement, or any undiscovered node

RULE 4 — EDGE PREREQUISITE
An edge between nodes A and B can only become visible if BOTH A and B are already visible.
No edges to hidden nodes. No edges revealing topology before investigation actions.

RULE 5 — STATE PROGRESSION IS UNIDIRECTIONAL
Nodes follow this path only: hidden → unknown → suspicious → compromised → analyzing → contained → safe
Never skip states. Never regress (except: contained → compromised ONLY if an attackerEvent fires after containment).
The criticalNodeId is the last node to be contained — it must be visible throughout and create sustained tension.`
}

function buildSchemaSection(): string {
  return `## Output Instructions

Return a single valid JSON object that exactly matches the schema below. No markdown, no extra text.

The "actionEffects" field must cover every ActionId used in THIS scenario's "actions" array.
For EASY difficulty: only include the 6 IR actions declared above + status (7 total). Do NOT add actionEffects for excluded actions.
For MEDIUM/HARD: all ActionIds must be covered; for irrelevant ones, provide a minimal chat effect.
All nodeId and edgeId values inside actionEffects MUST match the ids you define in "nodes" and "edges".

## ⚠ CRITICAL — Progressive Revelation Rules (mandatory)

The simulation must feel like a LIVE investigation unfolding in real time. The player discovers the attack step by step.

### 1. Nodes — start hidden, reveal progressively
- ALL nodes must start as "hidden" EXCEPT the initial entry point ("unknown").
- Investigation actions MUST include node-state effects that transition 1-2 hidden nodes to "suspicious" or "compromised".
- Containment actions MUST include node-state effects that transition nodes to "contained".

### 2. Edges — start hidden, reveal progressively
- ALL edges must start as "hidden".
- Investigation actions that reveal connected nodes must also reveal their edges via edge-state effects.

### 3. Actions — start locked, unlock progressively
- Only the FIRST 1-2 actions may start as "available" (assess-alert, collect-evidence).
- ALL other actions must start as "locked".
- Each actionEffect MUST include "unlock-action" effects to unlock the next logical step.

MANDATORY unlock chain — every locked action must be reachable:
  assess-alert       → unlock: collect-evidence, analyze-indicators
  collect-evidence   → unlock: analyze-indicators (if not already)
  analyze-indicators → unlock: map-attack, assess-impact
  map-attack         → unlock: assess-impact, contain-primary
  assess-impact      → unlock: contain-primary, contain-secondary
  contain-primary    → unlock: contain-secondary, eradicate-root
  contain-secondary  → unlock: eradicate-root (if not already)
  eradicate-root     → unlock: verify-recover
  verify-recover     → unlock: document-findings
  document-findings  → MUST include: { "type": "game-over", "reason": "success" }

⚠ CRITICAL: If an action is "locked", there MUST be at least one other action whose effects include { "type": "unlock-action", "actionId": "<that-action>" }.

### 4. initialChat — count by seniority
- Junior: 4-5 messages (see SENIORITY MODE block for structure)
- SSR: 3-4 messages
- SR: 2-3 messages
- Expert: 1-2 messages
- Do NOT include analysis or conclusions in initialChat.
- Do NOT tell the player which exact command to run.

### 5. attackerEvents — pressure, not spoilers
- Include EXACTLY 2 attackerEvents. No more.
- Use them to create urgency after 60–120 seconds if the player hasn't acted.
- Do NOT use them to reveal all nodes upfront.
- ⚠ KNOWLEDGE FENCE — MANDATORY: Chat messages inside attackerEvents MUST NOT mention
  nodes, IPs, usernames, or systems that have NOT appeared in terminal output of a
  previously executed action. Attacker events create pressure — they do NOT reveal
  intelligence the player hasn't discovered yet.

JSON Schema:
{
  "id": "string (kebab-case)",
  "title": "string (max 60 chars)",
  "subtitle": "string (max 80 chars, technique description)",
  "narrative": "string (3-4 short paragraphs, second person, time-stamped opening)",
  "difficulty": "easy" | "medium" | "hard",
  "category": "string — MUST be exactly one of: cloud | identity | appsec | network | supply-chain | social-eng | ransomware | crypto | ai-security | ot-ics | soc-ops",
  "estimatedMinutes": "string (e.g. 15–20)",
  "scope": "string (e.g. AWS us-east-1, Azure East US, Corporate Network)",
  "criticalNodeId": "string (node that triggers accelerated game-over if compromised)",
  "objectives": ["string", ...],
  "stages": [
    { "id": StageId, "label": "string", "objective": "string", "durationSeconds": number }
    // Easy: 4 stages (alert, investigation, containment, debrief). Medium/Hard: 5 stages (add discovery). debrief always durationSeconds: 0.
  ],
  "nodes": [
    {
      "id": "string (kebab-case)",
      "kind": NodeKind,
      "label": "string",
      "sublabel": "string (optional)",
      "state": NodeState,  // "hidden" for all except entry point ("unknown")
      "icon": "string (single emoji)",
    }
  ],
  "edges": [
    {
      "id": "string (kebab-case)",
      "source": "string (node id)",
      "target": "string (node id)",
      "kind": EdgeKind,
      "label": "string (optional)",
      "state": "hidden"
    }
  ],
  "actions": [
    {
      "id": ActionId,
      "label": "string (role-appropriate label)",
      "description": "string (what this action does in this scenario)",
      "command": "string (what the player types in terminal, e.g. 'inspect-identity svc-account')",
      "terminalOutput": [
        { "kind": "output"|"warn"|"error"|"highlight"|"blank", "text": "string" }
      ],
      "targetNodeId": "string (optional — node to animate during execution)",
      "state": ActionState  // only first 1-2 "available", rest MUST be "locked"
    }
    // Easy: 7 ActionIds (6 IR + status). Medium: 9. Hard: 11. See DIFFICULTY block.
  ],
  "artifacts": [
    {
      "id": "string (kebab-case)",
      "kind": ArtifactKind,
      "title": "string",
      "content": "string (2-3 lines max, realistic but brief)",
      "visibleOnStart": false
    }
  ],
  "attackerEvents": [
    {
      "id": "string",
      "triggerAfterSeconds": number,
      "triggerIfStageIs": StageId,
      "effects": Effect[]
    }
  ],
  "initialChat": [
    { "role": ChatRole, "roleLabel": "string (optional override)", "text": "string", "timestamp": "HH:MM UTC", "highlight": ["string"] }
  ],
  "actionEffects": {
    "assess-alert": [ Effect[] ],
    "collect-evidence": [ Effect[] ],
    "analyze-indicators": [ Effect[] ],
    "map-attack": [ Effect[] ],
    "assess-impact": [ Effect[] ],
    "contain-primary": [ Effect[] ],
    "contain-secondary": [ Effect[] ],
    "eradicate-root": [ Effect[] ],
    "verify-recover": [ Effect[] ],
    "document-findings": [ Effect[], MUST include game-over success ],
    "status": [ Effect[] ]
  },
  "optimalSequence": [ActionId, ...],  // The ideal action order for this scenario (10 items, no "status")
  "actionFeedback": {  // Educational feedback per action (optional, improves debrief)
    "assess-alert": { "correctFeedback": "string (1 sentence why this was right)", "prematureFeedback": "string (1 sentence why skipping this is bad)", "skillTested": "string (e.g. Metodología, Evaluación de Riesgo)" },
    // ... one entry per ActionId (except status)
  },
  "prematureActionPenalties": {
    // Only for actions that have real prerequisites in THIS scenario
    // Format: "actionId": { "requiredFirst": [ActionId, ...], "penalty": number, "warningMessage": "string under 15 words" }
    // ⚠ penalty MUST be NEGATIVE (e.g. -50) — it is applied directly as a score delta
    "contain-primary":   { "requiredFirst": ["assess-impact"], "penalty": -50, "warningMessage": "string" },
    "eradicate-root":    { "requiredFirst": ["contain-primary", "contain-secondary"], "penalty": -50, "warningMessage": "string" },
    "verify-recover":    { "requiredFirst": ["eradicate-root"], "penalty": -50, "warningMessage": "string" }
  },
  "challengeDesign": {
    "hiloConductor": "string — ONE sentence: complete attack story. Format: '[Actor] comprometió [entry] via [técnica], [movimiento lateral], apuntando a [objetivo].'",
    "narrativeFrame": "A" | "B" | "C" | "D" | "E" | "F",
    "fictionalContext": {
      "companyName":    "string (nombre de empresa ficticia latinoamericana)",
      "companySector":  "string (industria + tamaño + ciudad, ej: 'HealthTech SaaS, 800 empleados, Montevideo')",
      "caseNumber":     "string (ej: 'INC-2026-0847')",
      "stakes":         "string (qué ocurre si el incidente no se contiene, ej: 'ANMAT audita mañana 09:00')",
      "timeContext":    "string (ej: '03:47 UTC, martes')"
    },
    "trapMap": {
      // ONLY include ActionIds that are traps in this specific scenario
      // Each key MUST be an ActionId from the actions array
      // T1=UrgencyOverride T2=ScopeBlindspot T3=EvidenceDestroyer T4=FalseRecovery T5=AnalysisParalysis T6=PartialClosure
      // DeliveryMode: A=silent B=character_pressure(chat) C=event_pressure(attackerEvent)
      // socialTrigger: ONLY for mode B — the chat message sent BEFORE the trap action becomes available
      // Example: "contain-primary": { "archetype": "T1", "deliveryMode": "B", "stageId": "investigation", "socialTrigger": "¡Aislá el servidor ya o perdemos todo!" }
      // Include 1-2 traps for easy, 2-3 for medium, 3-4 for hard
    }
  }
}

## Available enum values — READ CAREFULLY, these are NOT interchangeable:

NodeKind: "attacker" | "identity" | "compute" | "role" | "data" | "unknown"
EdgeKind: "credential-leak" | "assume-role" | "lateral-movement" | "trust-exploit" | "api-call"
StageId: "alert" | "investigation" | "discovery" | "containment" | "debrief"
ArtifactKind: "cloudtrail" | "trust-policy" | "timeline" | "terminal-output"
ChatRole: "security-lead" | "iam-team" | "cloud-ops" | "threat-intel"
ActionId: "assess-alert" | "collect-evidence" | "analyze-indicators" | "map-attack" | "assess-impact" | "contain-primary" | "contain-secondary" | "eradicate-root" | "verify-recover" | "document-findings" | "status"
ActionState: "available" | "recommended" | "locked" | "executed"

⚠ ENUM SEPARATION — NodeState and EdgeState have DIFFERENT values:

NodeState (used in nodes[].state AND in node-state effects):
  VALID: "hidden" | "unknown" | "suspicious" | "compromised" | "contained" | "safe"
  INVALID: "discovered", "active", "blocked" ← these are EdgeState values, NOT NodeState
  ✓ { "id": "db-prod", "state": "unknown" }
  ✗ { "id": "db-prod", "state": "discovered" }  ← WRONG, discovered is for edges only

EdgeState (used in edges[].state AND in edge-state effects):
  VALID: "hidden" | "discovered" | "active" | "blocked"
  INVALID: "unknown", "suspicious", "compromised" ← these are NodeState values, NOT EdgeState
  ✓ { "id": "e1", "state": "hidden" }
  ✗ { "id": "e1", "state": "compromised" }  ← WRONG, compromised is for nodes only

Effect types:
{ "type": "node-state", "nodeId": string, "state": NodeState }
{ "type": "edge-state", "edgeId": string, "state": EdgeState }
{ "type": "score", "delta": number }
{ "type": "threat", "delta": number }
{ "type": "chat", "message": { "role": ChatRole, "roleLabel": "string (optional)", "text": string, "timestamp": "now", "highlight": ["string"] } }
{ "type": "unlock-action", "actionId": ActionId }
{ "type": "lock-action", "actionId": ActionId }
{ "type": "recommend-action", "actionId": ActionId }
{ "type": "unlock-artifact", "artifactId": string }
{ "type": "advance-stage" }
{ "type": "game-over", "reason": string }

Replace all placeholder IDs with ACTUAL ids from your nodes/edges arrays.

## PRE-OUTPUT SELF-CHECK — verify each item before generating JSON:
□ Easy: exactly 6 IR ActionIds + status (7 total)? Medium/Hard: all 11?
□ Easy: exactly 4 stages? Medium/Hard: exactly 5 stages?
□ "document-findings" actionEffects include { "type": "game-over", "reason": "success" }?
□ "assess-alert" action starts as "available" (not "locked")?
□ Exactly 2 attackerEvents (no more, no less)?
□ Junior: 2+ artifacts with "visibleOnStart": true? Other seniority: "visibleOnStart": false on all?
□ Junior: initialChat has 4-5 messages? SSR/SR: 2-4 messages? Expert: 1-2 messages?
□ All nodes start as "hidden" except exactly one entry point with state "unknown"?
□ Every locked action is reachable via at least one "unlock-action" effect in another action?
□ No nodeId or edgeId referenced in effects that isn't defined in the nodes/edges arrays?
□ challengeDesign.hiloConductor is a single sentence tracing the complete attack story?
□ Easy: trapMap has exactly 1 trap (mode A, archetype T1 or T3)?
□ Medium/Hard: trapMap has 2+ traps with different archetypes?
□ Every trap in trapMap has a matching ActionId in the actions array?
□ Mode B traps: socialTrigger message exists AND is sent before the trap action is unlocked?
If any check fails, correct it before outputting JSON.

## ⚠ OUTPUT SIZE CONSTRAINT — MANDATORY
Your response MUST be a single COMPLETE JSON object under 6000 tokens.
STRICT LIMITS:
- terminalOutput: lines per action defined by SENIORITY MODE (Junior=4, SSR=3, SR=2-3, Expert=3). Do NOT override seniority rules.
- actionEffects: MAX 1 chat message per action, keep messages under 15 words. Use score, node-state, edge-state, unlock-action effects primarily.
- attackerEvents: EXACTLY 2 events, effects array MAX 2 items each
- artifacts: EXACTLY 2 artifacts, content MAX 2 lines each
- descriptions: MAX 1 short sentence (under 12 words)
- narrative: MAX 2 short paragraphs, each under 50 words
- actionFeedback messages: under 15 words each
- Do NOT include metadata field in nodes
- Do NOT add comments or explanations inside the JSON
COMPLETENESS OVER DETAIL — a shorter complete scenario beats a detailed truncated one.`
}

