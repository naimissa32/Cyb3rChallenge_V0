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
import type { NistMappingEntry } from "@/types/mitre-nist"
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
  /**
   * MITRE ATT&CK + NIST 800-61 mapping for this technique.
   * When present, injects HARD CONSTRAINTS into the prompt:
   * required artifacts, key indicators, canonical traps, and forbidden patterns.
   * Without this, the LLM generates artifacts and traps freely (legacy behavior).
   */
  nistMapping?: NistMappingEntry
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
  const difficulty              = input.difficulty ?? "medium"
  const difficultySection       = buildDifficultySection(difficulty)
  const attackerProfileSection  = buildAttackerProfileSection(difficulty)
  const frameworkDesignSection  = buildFrameworkDesignSection(options?.framework)
  const senioritySection        = buildSenioritySection(seniority)
  const narrativeUniqSection    = buildNarrativeUniquenessSection(seniority)
  const stageFlavorsSection     = buildStageFlavorsSection()
  const syncSection             = buildSynchronizationSection()
  const mitreNistSection        = buildMitreNistConstraintsSection(options?.nistMapping)
  const userRequestSection      = buildUserRequestSection(input)
  const schemaSection           = buildSchemaSection()

  const fixedChars =
    roleSection.length +
    narrativeSection.length +
    actionSection.length +
    difficultySection.length +
    attackerProfileSection.length +
    frameworkDesignSection.length +
    senioritySection.length +
    narrativeUniqSection.length +
    stageFlavorsSection.length +
    syncSection.length +
    mitreNistSection.length +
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
    attackerProfileSection,
    frameworkDesignSection,
    senioritySection,
    narrativeUniqSection,
    stageFlavorsSection,
    syncSection,
    researchSection,
    mitreNistSection,  // After research — LLM sees threat intel first, then hard constraints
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

STAGES (EXACTLY 4, sin "discovery"). Cada stage DEBE tener id, label, objective, durationSeconds:
  { "id": "alert",         "label": "Triage inicial",  "objective": "[personalizar: qué evalúa el jugador aquí]", "durationSeconds": 90  }
  { "id": "investigation", "label": "Investigación",   "objective": "[personalizar: qué recolecta/analiza]",      "durationSeconds": 300 }
  { "id": "containment",   "label": "Contención",      "objective": "[personalizar: qué contiene/erradica]",      "durationSeconds": 180 }
  { "id": "debrief",       "label": "Cierre",          "objective": "[personalizar: qué documenta y cierra]",     "durationSeconds": 30  }
  Total = 600s. Do NOT add a "discovery" stage. Reemplazar [personalizar: ...] con texto específico del escenario.

ACTIONS (EXACTLY 6 IR actions + status = 7 total):
  Use ONLY these ActionIds: assess-alert, collect-evidence, analyze-indicators,
  contain-primary, eradicate-root, document-findings.
  DO NOT include: map-attack, assess-impact, contain-secondary, verify-recover.
  Status is always included as the 7th action.

INITIAL STATE: assess-alert [available] + collect-evidence [available] = 2 decision options at start.
All others locked. Status is always available as utility (not a decision card).

EASY UNLOCK CHAIN — each action unlocks exactly 1 new decision option:
  assess-alert       → unlock: analyze-indicators
  collect-evidence   → unlock: analyze-indicators   ← same target (either path leads here)
  analyze-indicators → unlock: contain-primary
  contain-primary    → unlock: eradicate-root
  eradicate-root     → unlock: document-findings
  document-findings  → MUST include: { "type": "game-over", "reason": "success" }

RESULT AT EACH STEP:
  Start:                     2 options (assess-alert + collect-evidence)
  After 1 of the 2 initial:  2 options (the other + analyze-indicators)
  After both initial done:   1 option (analyze-indicators) — OK for easy, player is guided
  After analyze-indicators:  1 option (contain-primary)
  After contain-primary:     1 option (eradicate-root)
  After eradicate-root:      1 option (document-findings)

OPTIMAL SEQUENCE (6 actions):
  assess-alert → collect-evidence → analyze-indicators → contain-primary → eradicate-root → document-findings

GUIDANCE: Include "recommend-action" effects on ALL correct next steps. Player is always guided.
TRAPS: 1 trap only, delivery mode A (silent), archetype T1 or T3.`,

    medium: `## DIFFICULTY: MEDIUM — Real Decisions
STAGES (EXACTLY 5). Cada stage DEBE tener id, label, objective, durationSeconds:
  { "id": "alert",         "label": "Triage inicial",  "objective": "[personalizar]", "durationSeconds": 90  }
  { "id": "investigation", "label": "Investigación",   "objective": "[personalizar]", "durationSeconds": 180 }
  { "id": "discovery",     "label": "Descubrimiento",  "objective": "[personalizar]", "durationSeconds": 120 }
  { "id": "containment",   "label": "Contención",      "objective": "[personalizar]", "durationSeconds": 180 }
  { "id": "debrief",       "label": "Cierre",          "objective": "[personalizar]", "durationSeconds": 30  }
  Total = 600s. Reemplazar [personalizar] con texto específico del escenario.
ACTION AVAILABILITY: Start with 3 IR decision actions available (e.g. assess-alert, collect-evidence, analyze-indicators). Each action unlocks 2-3 next actions (branching paths). Do NOT include "recommend-action" effects — the player must decide without guidance.
NOTE: "status" is always available as a utility but is NEVER counted as one of the 3 decision options.
DECISION DESIGN: After analyze-indicators, both map-attack AND assess-impact should be available simultaneously. Only ONE is optimal at that point (usually map-attack because it reveals full scope before impact assessment). Create 2-3 moments where multiple valid-looking options compete.
OPTIMAL SEQUENCE: Must reflect the genuinely best decision at each branch point.`,

    hard: `## DIFFICULTY: HARD — Expert Challenge
STAGES (EXACTLY 5, same ids as medium, shorter durations). Cada stage DEBE tener id, label, objective, durationSeconds:
  { "id": "alert",         "label": "Triage inicial",  "objective": "[personalizar]", "durationSeconds": 60  }
  { "id": "investigation", "label": "Investigación",   "objective": "[personalizar]", "durationSeconds": 150 }
  { "id": "discovery",     "label": "Descubrimiento",  "objective": "[personalizar]", "durationSeconds": 90  }
  { "id": "containment",   "label": "Contención",      "objective": "[personalizar]", "durationSeconds": 150 }
  { "id": "debrief",       "label": "Cierre",          "objective": "[personalizar]", "durationSeconds": 30  }
  Total = 480s. Reemplazar [personalizar] con texto específico del escenario.
ACTION AVAILABILITY: Start with 3 IR decision actions available: assess-alert, collect-evidence, analyze-indicators. Each action unlocks 2-3 next actions (maximum branching). Do NOT include "recommend-action" effects.
NOTE: "status" is always available as a utility but is NEVER counted as one of the 3 decision options.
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

/**
 * buildAttackerProfileSection
 *
 * Tells the LLM which attacker profile to use for this challenge.
 * The profile determines which IR decision is CORRECT — so the same action
 * (e.g. contain-primary) can be right in one challenge and a trap in another.
 * This is the core mechanism that prevents players from using a memorized heuristic.
 */
function buildAttackerProfileSection(difficulty: "easy" | "medium" | "hard"): string {
  return `## ATTACKER PROFILE — determina cuál es la decisión correcta

Elegí UNO de estos perfiles para este challenge. El perfil debe coincidir con el vector de ataque del topic.
El attackerProfile va dentro de challengeDesign.attackerProfile.

PERFILES DISPONIBLES:
  smash-and-grab:     Rápido, ruidoso, objetivo simple (exfiltración rápida o daño).
                      → contener-primero es CORRECTO. El atacante no tiene backup plan.
                      → Easy/junior: usar este perfil.

  apt-persistent:     Silencioso, multicanal, ya lleva días/semanas adentro.
                      → investigar-primero es CORRECTO. Contener sin mapear deja vectores abiertos.
                      → Medium preferred.

  insider:            Tiene acceso legítimo. Los IOCs son ambiguos.
                      → El containment simple no alcanza. verify-recover es crítico.
                      → Medium/Hard.

  ransomware-staged:  Ya está en el sistema esperando. Cada minuto = más datos cifrados.
                      → El tiempo es el factor clave. analyze-indicators es trampa (muy lento).
                      → Hard preferred.

  supply-chain:       El vector es una herramienta o dependencia confiable.
                      → El primer sistema identificado NO es el root cause. map-attack obligatorio.
                      → Hard.

REGLA CRÍTICA: El attackerProfile cambia cuál es la trampa.
  En smash-and-grab: contain-primary antes de analyze-indicators = CORRECTO
  En apt-persistent:  contain-primary antes de analyze-indicators = TRAMPA T1${difficulty === "easy" ? `

Para EASY: usar smash-and-grab o apt-persistent (simples). El jugador es guiado.` : `

Para MEDIUM/HARD: rotar el perfil en cada challenge — no repetir el mismo dos veces seguidas.
El jugador no puede usar la misma heurística: debe leer el escenario cada vez.`}`
}

/**
 * buildSchemaSection — Spec-Driven Output Schema
 *
 * Alineada 1:1 con lib/simulation/scenario-form-schema.ts (12 secciones).
 * ⚠ Si modificás el schema Zod, actualizá esta función también.
 */
function buildSchemaSection(): string {
  return `## OUTPUT — JSON Spec (12 secciones, sin markdown, sin texto extra)

Producí UN objeto JSON válido con exactamente estas 12 secciones.
Usá los IDs reales de tus nodes/edges — NO placeholders como "node-id-here".

## S1 — IDENTIDAD
"id":               string, kebab-case, ≤40 chars
"title":            string, 5–60 chars
"subtitle":         string, 5–80 chars (técnica + sistema, ej: "Privilege Escalation · AWS IAM")
"category":         EXACTAMENTE uno de: cloud | identity | appsec | network | supply-chain | social-eng | ransomware | crypto | ai-security | ot-ics | soc-ops
"difficulty":       easy | medium | hard
"estimatedMinutes": string (ej: "10–15 min")
"scope":            string opcional (ej: "AWS us-east-1")
"objectives":       array de 1–5 strings

## S1b — ETAPAS (stages[]) — CAMPO OBLIGATORIO top-level
Array de etapas del challenge. OBLIGATORIO. Easy=4 etapas. Medium/Hard=5 etapas.
Cada objeto DEBE tener exactamente estos 4 campos:
  "id":              EXACTAMENTE uno de: alert | investigation | discovery | containment | debrief
  "label":           string, nombre corto de la etapa (ej: "Triage inicial", "Análisis forense")
  "objective":       string, qué debe lograr el jugador en esta etapa (1 oración específica al escenario)
  "durationSeconds": integer ≥0

Ver SECCIÓN DIFFICULTY para los valores exactos de durationSeconds y qué ids incluir según dificultad.

## S2 — CONTEXTO FICTICIO (dentro de challengeDesign.fictionalContext)
"companyName":   empresa ficticia latinoamericana
"companySector": industria + tamaño + ciudad (ej: "HealthTech SaaS, 800 empleados, Montevideo")
"caseNumber":    formato EXACTO: INC-YYYY-NNNN (ej: "INC-2026-0847")
"stakes":        evento específico que hace urgente el incidente (ej: "ANMAT audita mañana 09:00")
"timeContext":   día y hora (ej: "03:47 UTC, martes")

## S3 — DISEÑO NARRATIVO (dentro de challengeDesign + campo top-level narrative)
"hiloConductor":   UNA frase: "[Actor] comprometió [entry] via [técnica], [movimiento], apuntando a [objetivo]"
"narrativeFrame":  A | B | C | D | E | F
"stageFlavors":    Record<StageId, "A"|"B"|"C"> — declarado en challengeDesign (1 letter per stage present)
"attackerProfile": EXACTAMENTE uno de: smash-and-grab | apt-persistent | insider | ransomware-staged | supply-chain
                   Debe coincidir con el perfil declarado en la sección ATTACKER PROFILE.
"narrative":       campo top-level, 3–4 párrafos cortos, segunda persona, apertura con timestamp

## S4 — CHAT INICIAL (initialChat[])
Cantidad por seniority: Junior=4-5 | SSR=3-4 | SR=2-3 | Expert=1-2
  role:      security-lead | iam-team | cloud-ops | threat-intel
  roleLabel: string opcional (ej: "Sarah Chen — Security Lead")
  text:      string 5–500 chars
  timestamp: string (ej: "03:47 UTC")
  highlight: array de términos técnicos a resaltar
REGLA: No analizar ni concluir. No decir el comando exacto a ejecutar.

## S5 — GRAFO DE ATAQUE (nodes[] + edges[])
nodes[]: 2–12 nodos. EXACTAMENTE 1 entry point con state "unknown". RESTO: state "hidden".
  { "id": kebab-case, "kind": NodeKind, "label": string, "sublabel"?: string, "state": NodeState, "icon": emoji }

edges[]: 1–20 edges. TODOS con state "hidden".
  { "id": kebab-case, "source": nodeId, "target": nodeId, "kind": EdgeKind, "label"?: string, "state": "hidden" }

NodeKind (6): attacker | identity | compute | role | data | unknown
NodeState (6): hidden | unknown | suspicious | compromised | contained | safe
EdgeKind (5):  credential-leak | assume-role | lateral-movement | trust-exploit | api-call
EdgeState (4): hidden | discovered | active | blocked

⚠ CRÍTICO — NodeState ≠ EdgeState:
  "discovered"/"active"/"blocked" → SOLO edges. "suspicious"/"compromised"/"contained" → SOLO nodes.

## S6 — ACCIONES (actions[])
Easy (7):        assess-alert | collect-evidence | analyze-indicators | contain-primary | eradicate-root | document-findings | status
Medium/Hard (11): + map-attack | assess-impact | contain-secondary | verify-recover

ESTADO INICIAL (cuántas acciones empiezan como "available"):
  Easy:         assess-alert + collect-evidence = 2 acciones available
  Medium/Hard:  assess-alert + collect-evidence + analyze-indicators = 3 acciones available
  TODAS las demás: state "locked"

Cada acción:
  id:            ActionId exacto de la lista arriba
  label:         3–80 chars, adaptado al rol
  description:   ≤200 chars, qué hace en ESTE escenario
  command:       2–100 chars (ej: "inspect-identity svc-account")
  terminalOutput: array de TerminalEntry — Junior=4 | SSR=3 | SR/Expert=2-3
  targetNodeId:  string? (nodo que muestra animación "analyzing")
  state:         available | locked
  tradeoff:      objeto OBLIGATORIO en todas las acciones excepto "status":
    benefit:     string — qué GANÁS si ejecutás esta acción AHORA (específico al escenario)
    cost:        string — qué SACRIFICÁS o arriesgás si ejecutás esta acción AHORA
    optimalWhen: string — condición bajo la cual esta acción es la correcta en IR real
    ⚠ Los tradeoffs deben ser específicos al attackerProfile. Ej: en "smash-and-grab",
      contain-primary tiene benefit="Corta exfiltración inmediatamente" y cost="Mínimo — el atacante ya expuso lo que quería"
      pero en "apt-persistent" el mismo contain-primary tiene cost="El atacante pivota a vector secundario que no mapeaste"

TerminalEntry: { "kind": command|output|warn|error|system|blank|highlight, "text": string ≤300 }

## S7 — EFECTOS POR ACCIÓN (actionEffects{})
Record<ActionId, Effect[]>. Una key por cada ActionId incluido en el challenge.
Scoring: acción correcta ≥+100 | document-findings=+150 | trampa ≤-75 (negativo)

CADENA DE DESBLOQUEO — REGLA CRÍTICA:
⚠ El jugador NUNCA debe quedar con menos de 2 opciones disponibles simultáneamente (sin contar las ya ejecutadas).
⚠ NO desbloquear acciones que ya están "available" desde el inicio — eso desperdicia un efecto y no agrega opciones.

CADENA PARA EASY (2 acciones al inicio):
  assess-alert       → unlock: analyze-indicators
  collect-evidence   → unlock: analyze-indicators (si aún no fue desbloqueada por assess-alert, de lo contrario omitir)
  analyze-indicators → unlock: contain-primary
  contain-primary    → unlock: eradicate-root
  eradicate-root     → unlock: document-findings
  document-findings  → OBLIGATORIO: { "type": "game-over", "reason": "success" }

CADENA PARA MEDIUM/HARD (3 acciones al inicio: assess-alert + collect-evidence + analyze-indicators):
Las 3 ya están available desde el inicio — NO las vuelvas a desbloquear en los efectos.
Cada acción de fase 1 desbloquea 1 acción de fase 2 (distinta para cada una):

  FASE 1 → FASE 2:
    assess-alert       → unlock: map-attack
    collect-evidence   → unlock: assess-impact
    analyze-indicators → unlock: contain-primary   ← trampa T1: disponible pero prematura

  FASE 2 → FASE 3 (el jugador tiene map-attack + assess-impact + contain-primary disponibles):
    map-attack         → unlock: contain-secondary
    assess-impact      → unlock: contain-secondary  (redundante pero garantiza opciones)
    contain-primary    → unlock: eradicate-root

  FASE 3 → DEBRIEF (≥2 opciones siempre):
    contain-secondary  → unlock: eradicate-root
    eradicate-root     → unlock: verify-recover + document-findings  (trampa T6: documentar sin verificar)
    verify-recover     → unlock: document-findings
    document-findings  → OBLIGATORIO: { "type": "game-over", "reason": "success" }

Efectos disponibles:
  { "type": "node-state",       "nodeId": existingNodeId,     "state": NodeState }
  { "type": "edge-state",       "edgeId": existingEdgeId,     "state": EdgeState }
  { "type": "score",            "delta": integer }
  { "type": "threat",           "delta": integer -50..+50 }
  { "type": "chat",             "message": ChatMessage }
  { "type": "unlock-action",    "actionId": ActionId }
  { "type": "lock-action",      "actionId": ActionId }
  { "type": "recommend-action", "actionId": ActionId }       ← solo en easy
  { "type": "unlock-artifact",  "artifactId": existingArtifactId }
  { "type": "advance-stage" }
  { "type": "game-over",        "reason": string }

Límite: MAX 1 chat por acción. Easy: MAX 4 efectos totales. Medium/Hard: MAX 5 efectos totales.
Prioridad: unlock-action (obligatorio según cadena) → score (obligatorio) → node-state → chat.

## S8 — ARTEFACTOS (artifacts[])
EXACTAMENTE 2 artefactos.
  id:            kebab-case, debe coincidir con unlock-artifact effects
  kind:          cloudtrail | trust-policy | timeline | terminal-output
  title:         string 3–100 chars
  content:       MAX 2 líneas de logs/políticas reales pero breves
  visibleOnStart: Junior → true en primeros 2. Otros → false

## S9 — EVENTOS DEL ATACANTE (attackerEvents[])
EXACTAMENTE 2 eventos. Crean presión — NO revelan información nueva (knowledge fence).
  id:                  string
  triggerAfterSeconds: integer 30–600
  triggerIfStageIs:    StageId opcional
  effects:             1–2 efectos (preferentemente chat + threat)

⚠ Los mensajes de chat de attackerEvents NO pueden mencionar nodos/IPs/sistemas
  que no hayan aparecido en terminalOutput de una acción ya ejecutada.

## S10 — TRAMPAS (challengeDesign.trapMap{})
Record<ActionId, TrapDefinition>. Solo ActionIds que son trampas en ESTE escenario.
Easy=1 | Medium=2-3 | Hard=3-4. Al menos 2 arquetipos distintos.
  archetype:     T1|T2|T3|T4|T5|T6
    T1=UrgencyOverride  T2=ScopeBlindspot  T3=EvidenceDestroyer
    T4=FalseRecovery    T5=AnalysisParalysis  T6=PartialClosure
  deliveryMode:  A=Silenciosa | B=PresionSocial | C=PresionPorEvento
  stageId:       EXACTAMENTE uno de: alert | investigation | discovery | containment | debrief
  socialTrigger: string REQUERIDO si deliveryMode=B (enviado ANTES de desbloquear la trampa)

## S10b — PIVOT MOMENT + DEBRIEF NARRATIVE (dentro de challengeDesign)
pivotMoment (OBLIGATORIO en medium/hard, omitir en easy):
  Giro narrativo que rompe los supuestos iniciales. Debe sentirse como una revelación real, no un aviso.
  triggerAfterActions: integer — número de acciones ejecutadas que dispara el pivot (recomendado: 3–5)
  reveal:              string — qué nueva información cambia el entendimiento del incidente
                       Ejemplo: "El token comprometido pertenece al proveedor de pagos, no a un empleado interno."
  effect:              EXACTAMENTE uno de:
    new-vector         → se descubre un vector de ataque adicional no visible antes
    scope-expansion    → el alcance del compromiso es más amplio de lo creído
    false-lead         → la pista inicial era incorrecta, hay que replantear la investigación
    insider-reveal     → se confirma participación interna (accidental o maliciosa)
  chatMessage:         objeto ChatMessage SIN campo "id" — mensaje que el Security Lead o equipo envía al revelar el pivot:
    { "role": ChatRole, "roleLabel"?: string, "text": string, "timestamp": string, "highlight": string[] }
  ⚠ El pivot NO puede revelar información que ya esté en terminalOutput de acciones anteriores.
  ⚠ El pivot NO puede nombrar nodos que aún no hayan aparecido en el grafo.

debriefNarrative (OBLIGATORIO en todos los niveles):
  Historia-consecuencia post-juego. Muestra qué pasó en el mundo del escenario según las decisiones del jugador.
  outcome:                success | partial | failure
                          → success si el jugador ejecutó document-findings en tiempo
                          → partial si completó pero con errores metodológicos (trampas activadas)
                          → failure si el timer expiró o game-over por error crítico
  headline:               string ≤80 chars — titular de 1 oración que resume el incidente y su desenlace
                          Ejemplo: "Exfiltración contenida a tiempo — 12 registros de pacientes expuestos"
  missedEvidence:         array de 1–3 strings — evidencia que existía en el escenario pero el jugador no encontró
                          Ejemplo: ["Log de CloudTrail mostraba 3 IPs adicionales", "Token de staging también comprometido"]
  propagatedConsequences: array de 1–3 strings — qué pasó en el mundo ficticio por las decisiones tomadas
                          Ejemplo: ["ANMAT notificada con 6h de delay", "Proveedor X suspendido preventivamente"]
  attackerAchievedGoal:   boolean — ¿el atacante logró su objetivo a pesar de la respuesta?
  alternativePath:        string ≤200 chars — qué habría ocurrido si el jugador siguió la secuencia óptima

## S11 — FEEDBACK EDUCATIVO (actionFeedback{})
Record<ActionId, FeedbackEntry>. Una entry por acción (excepto status).
  correctFeedback:   ≤20 palabras — POR QUÉ fue correcto en ESTE escenario. Mencionar artefacto, nodo o dato concreto. NO genérico.
  prematureFeedback: ≤20 palabras — QUÉ info faltaba y QUÉ consecuencia tuvo. Si trampa cognitiva, describir el sesgo sin usar T1-T6.
  skillTested:       ≤10 palabras — competencia evaluada (ej: "Metodología · IR Process")

## S12 — SECUENCIA ÓPTIMA (optimalSequence[])
Array de ActionIds en orden óptimo. 5–10 items. Sin "status". Sin duplicados.
Debe incluir "document-findings". Refleja la metodología IR correcta para ESTE ataque.

## S13 — THREAT FEED (threatFeed[])
EXACTAMENTE 5 entradas. Presión narrativa en tiempo real — NO revelan info nueva.
Distribuir entre segundos 20 y 480. Evitar coincidir con attackerEvents ±15s.
  text:                  string ≤60 chars — actividad del atacante en tiempo presente, sin mencionar nodos no descubiertos aún
  triggerAfterSeconds:   integer 20–480

## S14 — EVIDENCIA CONSULTABLE (queryableEvidence[])
SOLO para medium/hard. Easy: OMITIR (no incluir el campo).
0–3 items. Piezas de evidencia oculta que el jugador puede descubrir con comandos libres en la terminal.
El jugador tiene que INFERIR que puede interrogar el sistema — no se le dice explícitamente.

Cada item:
  id:              kebab-case único
  triggerPatterns: array de 2-3 keywords — TODOS deben aparecer en el input del jugador (case-insensitive)
                   Ejemplo: ["decode", "jwt"] → dispara con "decode jwt eyJhbGc..." o "jwt decode <token>"
                   Ejemplo: ["query", "svc-deploy", "history"] → dispara con "query history svc-deploy"
  output:          2-3 TerminalEntry — la evidencia oculta que se revela. Debe aportar contexto nuevo,
                   no repetir lo que ya está en terminalOutput de las acciones principales.
  requiresAction:  ActionId — evidencia solo disponible DESPUÉS de ejecutar esta acción
                   (ej: la evidencia de JWT solo tiene sentido después de collect-evidence)
  scoreBonus:      integer 25–75 — puntos por encontrar esta evidencia por primera vez
  hint:            string ≤40 chars — pista vaga que aparece en 'help' (NO revelar los triggerPatterns)
                   Ejemplo: "Intentá examinar el token de autenticación" (no dice "decode jwt")

REGLA: La evidencia consultable debe reforzar el hiloConductor — no es información aleatoria.
REGLA: triggerPatterns deben incluir siempre un término técnico específico del escenario (IP, nombre de servicio, tipo de artefacto).
REGLA: requiresAction es OBLIGATORIO — la evidencia oculta no puede encontrarse antes de establecer contexto básico.

PRE-OUTPUT SELF-CHECK — verificar antes de generar el JSON:
□ category es exactamente uno de los 11 valores?
□ stages[]: Easy=4 / Medium/Hard=5, con id/label/objective/durationSeconds?
□ stageIds SOLO: alert | investigation | discovery | containment | debrief?
□ exactamente 1 nodo "unknown"? Todos los edges con state "hidden"? Source/target existen en nodes[]?
□ Easy=7 acciones, Medium/Hard=11? Estados iniciales correctos?
□ Todas las acciones excepto "status" tienen tradeoff (benefit/cost/optimalWhen)?
□ document-findings tiene { "type": "game-over", "reason": "success" }?
□ Cada acción locked tiene al menos un unlock-action en otra acción?
□ Todos los nodeIds/edgeIds en effects existen en nodes[]/edges[]?
□ trapMap keys son ActionIds válidos? Trampas B tienen socialTrigger?
□ debriefNarrative presente con outcome/headline/missedEvidence/propagatedConsequences/alternativePath?
□ optimalSequence: sin "status", sin duplicados, con "document-findings"?
Si algún check falla, corregilo antes de generar el JSON.

## ⚠ LÍMITE DE TOKENS — OBLIGATORIO
Respuesta completa ≤ 6000 tokens. Si excede, recortá en este orden:
1. terminalOutput: según SENIORITY MODE (Junior=4, SSR=3, SR/Expert=2-3)
2. actionEffects: MAX 1 chat por acción, mensajes ≤15 palabras
3. artifacts.content: MAX 2 líneas cada uno
4. narrative: MAX 2 párrafos cortos
5. actionFeedback: ≤15 palabras por campo
Completitud primero — scenario corto y completo > scenario detallado y truncado.`
}

// ─── MITRE + NIST Constraints Section ────────────────────────────────────────

/**
 * Builds the MITRE ATT&CK + NIST 800-61 hard constraints section.
 *
 * When a NistMappingEntry is provided, this section tells the LLM exactly:
 * - Which MITRE technique this scenario must be anchored to
 * - Which artifacts MUST be present (by kind and key terms)
 * - Which IoCs/indicators must appear in artifact content
 * - Which traps are canonical for each NIST phase (not to invent alternatives)
 * - Which patterns are forbidden for this technique
 *
 * Returns empty string when nistMapping is undefined — the pipeline
 * degrades cleanly to legacy free-form generation.
 *
 * Position in prompt: after researchSection (LLM sees threat intel first),
 * before userRequestSection (overrides anything vague in the request).
 */
function buildMitreNistConstraintsSection(nistMapping?: NistMappingEntry): string {
  if (!nistMapping) return ""

  const lines: string[] = []

  lines.push(`## MITRE ATT&CK ANCHOR — HARD CONSTRAINTS (violation = broken challenge)`)
  lines.push(``)
  lines.push(`This scenario MUST be anchored to MITRE ATT&CK Technique ${nistMapping.techniqueId} (${nistMapping.techniqueName}) — ${nistMapping.tacticId} ${nistMapping.tacticName}.`)
  lines.push(`The following constraints are NON-NEGOTIABLE. Do not deviate from them.`)
  lines.push(`Include "mitreTechniqueId": "${nistMapping.techniqueId}" and "mitreTacticId": "${nistMapping.tacticId}" in the output JSON.`)

  // Required artifacts
  if (nistMapping.requiredArtifacts.length > 0) {
    lines.push(``)
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    lines.push(`REQUIRED ARTIFACTS — generate EXACTLY these (not generic alternatives):`)
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    nistMapping.requiredArtifacts.forEach((artifact, i) => {
      lines.push(`${i + 1}. [kind: ${artifact.kind}] ${artifact.description}`)
      lines.push(`   → content MUST include at least one of: [${artifact.keyTerms.slice(0, 6).join(", ")}]`)
    })
  }

  // Key indicators
  if (nistMapping.keyIndicators.length > 0) {
    lines.push(``)
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    lines.push(`KEY INDICATORS — at least 1 must appear in artifact content or terminal output:`)
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    nistMapping.keyIndicators.forEach((ind) => {
      lines.push(`- ${ind.name} (${ind.nistPhase} phase): [${ind.terms.slice(0, 4).join(", ")}]`)
    })
  }

  // Canonical traps per NIST phase
  const phaseNames = ["detection", "containment", "eradication", "recovery", "postIncident"] as const
  const allTraps: Array<{ phase: string; archetype: string; description: string }> = []

  for (const phase of phaseNames) {
    const constraints = nistMapping.nistPhaseConstraints[phase]
    if (!constraints) continue
    for (const trap of constraints.canonicalTraps) {
      allTraps.push({
        phase: phase === "postIncident" ? "post-incident" : phase,
        archetype: trap.archetype,
        description: trap.techniqueSpecificDescription,
      })
    }
  }

  if (allTraps.length > 0) {
    lines.push(``)
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    lines.push(`CANONICAL TRAPS — use THESE specific traps (not generic alternatives):`)
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    for (const trap of allTraps) {
      lines.push(`${trap.phase.toUpperCase()} phase trap (${trap.archetype}):`)
      lines.push(`  → ${trap.description}`)
    }
  }

  // Forbidden patterns (collect from all phases)
  const forbidden: string[] = []
  for (const phase of phaseNames) {
    const constraints = nistMapping.nistPhaseConstraints[phase]
    if (!constraints) continue
    forbidden.push(...constraints.forbiddenPatterns)
  }

  if (forbidden.length > 0) {
    lines.push(``)
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    lines.push(`FORBIDDEN PATTERNS — never include these:`)
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    for (const pattern of forbidden.slice(0, 6)) {
      lines.push(`- ${pattern}`)
    }
  }

  return lines.join("\n")
}

// ─── Stage Flavor System ─────────────────────────────────────────────────────

/**
 * Fuerza al LLM a seleccionar un flavor narrativo por etapa.
 * Mismo protocolo IR, framing completamente distinto en cada challenge.
 */
function buildStageFlavorsSection(): string {
  return `## STAGE FLAVOR SYSTEM — seleccioná 1 flavor por etapa (OBLIGATORIO)

Cada etapa debe sentirse como una situación distinta aunque el protocolo IR sea el mismo.
Elegí UN flavor (A, B o C) por etapa y usalo para adaptar:
  - El campo "objective" del stage (qué está en juego EN ESA ETAPA)
  - El tono del primer mensaje de chat de esa etapa
  - El timing del attacker event más cercano (si cae dentro de esa etapa)

Declarar como: challengeDesign.stageFlavors = { "alert": "A", "investigation": "C", ... }
No repetir la misma letra en más de 2 etapas consecutivas.

| Etapa | Flavor A | Flavor B | Flavor C |
|-------|----------|----------|----------|
| alert | SIEM internal — la plataforma propia lo detectó | External tip — cliente / partner / regulador reportó algo sospechoso | Self-discovery — el jugador encuentra la anomalía en revisión rutinaria, sin alerta |
| investigation | Forensic-first — evidencia antes de cualquier acción | Race condition — el atacante sigue activo, cada segundo suma | Fog of war — logs parciales o corruptos, hay que inferir con datos incompletos |
| discovery | Lateral spread — movimiento confirmado entre sistemas | Exfiltration live — extracción de datos en curso right now | Trust abuse — relación de confianza explotada (supply chain, insider, partner API) |
| containment | Surgical — contener sin ningún impacto al negocio | Emergency shutdown — se acepta downtime para cortar el sangrado | Deception mode — el atacante no sabe que fue contenido (sigue operando en honeypot) |
| debrief | Regulatory — documentar para auditoría inminente | Executive brief — junta / board espera comunicación en 30 min | Post-mortem — foco en lessons learned y plan de hardening futuro |

IMPORTANTE: el flavor NO cambia qué acciones están disponibles — solo el framing narrativo del objetivo y el chat.`
}

// ─── Educational Enrichment Prompt ───────────────────────────────────────────

/**
 * Builds a focused prompt for educational enrichment generation.
 *
 * Runs in PARALLEL with the main scenario generation call on claude-haiku (~5-8s).
 * The main gameplay call (GPT-4.1) takes ~80-100s — by the time it returns,
 * the educational enrichment is already done. Total cost: 0 extra latency.
 *
 * Output fields injected into the scenario post-generation:
 *   cveReferences, cvssScore, exploitMechanism, attackChain, realIncidentContext,
 *   preventionControls, keyLearnings
 *
 * These fields are semantically independent of nodeIds/actionIds — safe to
 * generate in a separate call with no risk of cross-reference errors.
 */
export function buildEducationalEnrichmentPrompt(
  input: ScenarioGenerationInput,
  research: ValidatedInformation
): string {
  const lines: string[] = []

  lines.push(`You are a cybersecurity educator. Generate educational context for an incident response challenge.`)
  lines.push(``)
  lines.push(`TOPIC: ${input.topic}`)
  if (input.sector) lines.push(`SECTOR: ${input.sector}`)
  lines.push(``)

  // Inject research context
  const vulns = research.vulnerabilities ?? []
  const topCve = vulns[0]
  if (topCve) {
    lines.push(`PRIMARY CVE: ${topCve.cve} — CVSS ${topCve.cvssScore} ${topCve.severity}`)
    lines.push(`DESCRIPTION: ${topCve.description.substring(0, 300)}`)
    lines.push(`AFFECTED: ${topCve.affectedSystems.slice(0, 3).join(", ")}`)
    lines.push(`ATTACK VECTORS: ${topCve.attackVectors.slice(0, 3).join(", ")}`)
  }

  const mitreTechniques = research.attackStructure?.mitreTechniques?.slice(0, 4) ?? []
  if (mitreTechniques.length > 0) {
    lines.push(`MITRE TECHNIQUES: ${mitreTechniques.join(", ")}`)
  }

  const attackMechanism = research.context?.attackMechanism
  if (attackMechanism) {
    lines.push(`ATTACK MECHANISM: ${attackMechanism.substring(0, 200)}`)
  }

  const patches = research.resolution?.patches?.slice(0, 2) ?? []
  if (patches.length > 0) {
    lines.push(`KNOWN PATCHES: ${patches.map(p => `${p.vendor} ${p.product} v${p.version}`).join("; ")}`)
  }

  lines.push(``)
  lines.push(`OUTPUT: A single valid JSON object with EXACTLY these fields. No markdown, no explanation.`)
  lines.push(``)
  lines.push(`{`)
  lines.push(`  "cveReferences": string[],`)
  lines.push(`  "cvssScore": string,`)
  lines.push(`  "exploitMechanism": string,`)
  lines.push(`  "attackChain": [{ "step": number, "description": string, "techniqueId": string, "techniqueName": string }],`)
  lines.push(`  "realIncidentContext": string,`)
  lines.push(`  "preventionControls": {`)
  lines.push(`    "immediatePatches": string[],`)
  lines.push(`    "hardeningSteps": string[],`)
  lines.push(`    "detectionRules": string[],`)
  lines.push(`    "credentialHygiene": string[],`)
  lines.push(`    "frameworkPhaseMapping": { "Detección": string, "Análisis": string, "Contención": string, "Erradicación": string, "Recuperación": string }`)
  lines.push(`  },`)
  lines.push(`  "keyLearnings": {`)
  lines.push(`    "techniquesExercised": [{ "id": string, "name": string, "observation": string }],`)
  lines.push(`    "conceptKey": string`)
  lines.push(`  }`)
  lines.push(`}`)
  lines.push(``)
  lines.push(`Rules:`)
  lines.push(`- cveReferences: CVE IDs from the topic (empty array if none)`)
  lines.push(`- cvssScore: "9.8 CRITICAL" format, or "" if no CVE`)
  lines.push(`- exploitMechanism: 2-3 sentences — HOW the exploit works and WHY it succeeds technically`)
  lines.push(`- attackChain: 3-6 ordered steps of the REAL attack (not the challenge). techniqueId/Name from MITRE ATT&CK.`)
  lines.push(`- realIncidentContext: 2 sentences: [1] real incident/pattern [2] where the simulation begins in the attack chain`)
  lines.push(`- preventionControls.immediatePatches: MAX 3 items, specific commands or version targets`)
  lines.push(`- preventionControls.hardeningSteps: MAX 5 items, CIS CSC reference when applicable`)
  lines.push(`- preventionControls.detectionRules: MAX 4 items, log path + pattern + tool`)
  lines.push(`- preventionControls.credentialHygiene: MAX 3 items, only if credentials involved; empty array otherwise`)
  lines.push(`- keyLearnings.techniquesExercised: 2-4 items; observation ≤15 words, second person, scenario-specific`)
  lines.push(`- keyLearnings.conceptKey: ONE sentence, the most important operational insight, specific to this attack type`)
  lines.push(`- Be specific to THIS attack, not generic. Empty strings/arrays for CVE fields if no CVE exists.`)

  return lines.join("\n")
}

// ─── Fin del archivo ──────────────────────────────────────────────────────────

