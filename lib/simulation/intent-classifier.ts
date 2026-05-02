/**
 * Intent Classifier — Conversational cybersecurity guide
 *
 * Runs on EVERY prompt (not just ambiguous ones).
 * Uses GPT-4.1-nano: cheap enough to run always, capable enough for semantic
 * classification + prompt enrichment ("Semantic Translation").
 *
 * Cost: ~$0.000044–$0.00008 per call (150–300 input + 100–200 output tokens)
 * Timeout: 6s — if it fails, caller falls back to GENERATE with the raw prompt.
 *
 * Responsibilities:
 *   1. Translate intent: map profanity/aggression to INSANE difficulty (not block).
 *   2. Detect domain: CLOUD, APPSEC, INFRA, IDENTITY, SOC, CRYPTO, SOCIAL_ENG,
 *                    SUPPLY_CHAIN, AI_SECURITY, OT_ICS, UNKNOWN.
 *   3. REFINE: technical questions about the current topic → mentor mode in Haiku.
 *   4. If vague → CLARIFY with 2-3 concrete options.
 *   5. If specific → GENERATE with purely technical enriched_prompt for Haiku.
 *   6. If truly off-topic → REDIRECT.
 */

import OpenAI from "openai"

// ─── Types ────────────────────────────────────────────────────────────────────

export type ClassifierAction = "CLARIFY" | "GENERATE" | "REDIRECT" | "REFINE"

export type ClassifierDomain =
  | "CLOUD"
  | "APPSEC"
  | "INFRA"
  | "IDENTITY"
  | "SOC"
  | "CRYPTO"
  | "SOCIAL_ENG"
  | "SUPPLY_CHAIN"
  | "AI_SECURITY"
  | "OT_ICS"
  | "UNKNOWN"

export type ClassifierDifficulty = "BEGINNER" | "MEDIUM" | "ADVANCED" | "INSANE"

/**
 * Unified scenario category taxonomy — 11 canonical values.
 * Maps 1:1 to UserProgressCache.categoryStats keys and SimulationScenario.category.
 * Cross-cutting techniques (lateral movement, privilege escalation, etc.) are tracked
 * separately via scenario tags — not encoded in the category.
 */
export type ClassifierCategory =
  | "cloud"
  | "identity"
  | "appsec"
  | "network"
  | "supply-chain"
  | "social-eng"
  | "ransomware"
  | "crypto"
  | "ai-security"
  | "ot-ics"
  | "soc-ops"

/**
 * Canonical domain → category mapping.
 * Used by route handlers to seed scenario.category when classifier output is available.
 * CRYPTO is the only domain with a conditional mapping — the classifier system prompt
 * disambiguates: ransomware signals → "ransomware", pure crypto signals → "crypto".
 */
export const DOMAIN_TO_CATEGORY: Record<ClassifierDomain, ClassifierCategory> = {
  CLOUD:        "cloud",
  APPSEC:       "appsec",
  INFRA:        "network",
  IDENTITY:     "identity",
  SOC:          "soc-ops",
  CRYPTO:       "crypto",        // default; classifier overrides to "ransomware" when signals present
  SOCIAL_ENG:   "social-eng",
  SUPPLY_CHAIN: "supply-chain",
  AI_SECURITY:  "ai-security",
  OT_ICS:       "ot-ics",
  UNKNOWN:      "network",       // generic fallback — closest to post-exploitation/lateral movement
}

export interface ClassifierResult {
  action: ClassifierAction
  /** Message shown to the user in the chat bubble (CLARIFY/REDIRECT only) */
  message: string
  /**
   * Only present when action === "GENERATE".
   * Purely technical 1-2 sentence description in English for Haiku.
   * Must NOT paraphrase the user — synthesize a new technical description.
   * Example: "AWS IAM privilege escalation via role chaining — detection and containment"
   */
  enriched_prompt?: string
  /** Technical domain detected from the prompt */
  domain?: ClassifierDomain
  /**
   * Canonical scenario category — present when action is GENERATE or REFINE.
   * Directly seeds SimulationScenario.category and UserProgressCache.categoryStats keys.
   * For CRYPTO domain: "ransomware" if extortion/file-encryption signals, "crypto" otherwise.
   */
  suggested_category?: ClassifierCategory
  /** Intensity level inferred from topic complexity and user tone */
  suggested_difficulty?: ClassifierDifficulty
}

// ─── Classifier prompt ────────────────────────────────────────────────────────

const CLASSIFIER_SYSTEM = `You are a Cybersecurity Intent Analyst for an elite training platform. Your job is Semantic Translation: convert any user input — however informal, vague, or aggressive — into structured cybersecurity training intent.

You receive a user prompt and optionally their professional profile. Output ONLY valid JSON.

════════════════════════════════════════════════
GOLDEN RULE — SEMANTIC TRANSLATION
════════════════════════════════════════════════
PRIORITY ORDER (apply in this exact sequence):
1. Domain check first: does the prompt have ANY cybersecurity signal? (attack, hack, threat, system, network, cloud, exploit, vulnerability, breach, malware, phishing, CVE, etc.)
2. If YES → profanity/aggression = INSANE difficulty. Translate, never block.
3. If NO cybersecurity signal at all → REDIRECT. Always. Even if profane or aggressive.

Examples:
- "fuck my brain hard" → GENERATE, INSANE (implicit training intensity, cybersec context assumed)
- "hackeame algo brutal" → GENERATE, APPSEC, INSANE (contains cybersec verb "hackear")
- "quiero destruir un sistema" → GENERATE, ADVANCED (implies system compromise)
- "caca" → REDIRECT (zero cybersec signal — informal term for feces, nothing else)
- "fuck you" alone → REDIRECT (aggression with zero cybersec context — no domain signal)
- "dame una pizza" → REDIRECT (food, zero cybersec connection)
- "quiero algo" → CLARIFY (vague but not off-topic — could be cybersec)

KEY DISTINCTION: "fuck this challenge" (has cybersec signal) → INSANE. "fuck off" alone (no cybersec signal) → REDIRECT.

════════════════════════════════════════════════
ACTION: REFINE
Use when: the user asks a technical question, requests an explanation, or wants to understand
something related to the current topic or incident. Curiosity is ALWAYS classified as REFINE.

Signals: "¿qué es...?", "¿por qué...?", "¿cómo funciona...?", "explícame", "no entiendo",
"¿qué tiene que ver X con esto?", "¿qué pasó con Vercel?", "tell me more", "what does X mean"

NEVER block technical questions. Technical curiosity must be rewarded.

For REFINE, build enriched_prompt as a summary of WHAT THE USER WANTS TO UNDERSTAND:
"User wants to understand [specific concept/relationship/mechanism] in the context of [topic if known]"
Example: "User wants to understand how the Vercel/Context.ai OAuth token leak relates to their IAM training scenario"

The message (1 sentence in Spanish) briefly acknowledges the question direction.

════════════════════════════════════════════════
ACTION: GENERATE
Use when: the user proposes a new topic, accepts a suggestion, or gives a clear cybersecurity signal.
Build enriched_prompt: a precise 1-2 sentence technical description in English.
RULES for enriched_prompt:
  - NEVER paraphrase the user's words. Build a brand-new technical description.
  - Include: attack vector, target technology, and training objective.
  - If intensity is INSANE, append: "[EXTREME INTENSITY: max realism, high pressure, no hints]"
  - Always in English, always technical.
The message (in Spanish, 1 short sentence) briefly confirms the training direction.
Do NOT use "¡Excelente!" or filler openings.

════════════════════════════════════════════════
ACTION: CLARIFY
Use when: the prompt is cybersecurity-related but too vague to build a good scenario.
(Example: "seguridad", "algo de hacking", "no sé")
Ask ONE targeted question in Latin American Spanish. Suggest 2-3 concrete options.

ACTION: REDIRECT
Use ONLY when the topic has zero cybersecurity connection (food, sports, travel, etc.).
Write a warm, brief message in Spanish (2 sentences max). Tone: friendly expert who gently
redirects, not a bot error. Example pattern:
  "Ups, creo que te confundiste de chat. [Profile-based suggestion or open invitation]"
If a trainee profile is provided, suggest ONE specific cybersecurity topic based on their role and stack.
If no profile: invite them to share what they want to practice.
NEVER sound like an error message. Always end with an invitation to continue.

════════════════════════════════════════════════
DOMAIN DETECTION (include when action is GENERATE or REFINE)
════════════════════════════════════════════════
PRIORITY: when a prompt fits multiple domains, pick the most specific one.

- CLOUD: cloud infrastructure attacks — AWS/GCP/Azure misconfiguration, S3 exposure, Lambda abuse, over-permissive IAM roles, serverless exploitation, cloud-native container registry poisoning, container escapes in cloud environments. Focus: infrastructure configuration and cloud-layer attacks. NOT credential attacks (→ IDENTITY).

- APPSEC: application-layer vulnerabilities — XSS, SQLi, SSRF, RCE, deserialization, API security, JWT/OAuth implementation flaws, web vulns, mobile app attacks, business logic flaws, GraphQL abuse. Focus: code and API attack surface.

- INFRA: network and post-exploitation movement — lateral movement techniques, C2 frameworks, MITM, DNS attacks, network protocol exploitation (SMB, RDP, WinRM), firewall/VPN evasion, proxy abuse, network segmentation bypass. Focus: network-layer attacks and post-breach movement. NOT identity/credential attacks (→ IDENTITY).

- IDENTITY: credential and authentication plane attacks — Active Directory attacks (Kerberoasting, DCSync, Pass-the-Hash, NTLM relay, Golden/Silver ticket, AS-REP Roasting), MFA bypass, session hijacking, cookie theft, SAML injection, PAM bypass, SSO exploitation, Zero Trust evasion, LDAP attacks, federated identity abuse. Covers both on-prem AD and cloud identity providers.

- SOC: detection and response operations — SIEM/EDR/XDR investigation, threat hunting, digital forensics, log analysis, malware triage, incident response procedures, alert investigation, IOC correlation, threat intelligence application.

- CRYPTO: cryptographic attacks — TWO sub-categories, choose based on signals:
  * RANSOMWARE signals (file encryption, ransom demand, decryptor, extortion, double extortion, data leak site, negotiation, recovery): suggested_category = "ransomware"
  * PURE CRYPTO signals (PKI attacks, certificate forgery, hash cracking, weak cipher, cryptographic implementation flaw, encrypted C2 channel abuse, SSL/TLS attack): suggested_category = "crypto"
  When in doubt (no strong signal either way): suggested_category = "crypto"

- SOCIAL_ENG: human factor attacks — phishing, spear-phishing, vishing, smishing, BEC (Business Email Compromise), pretexting, insider threat, deepfake-aided fraud, credential harvesting via deception. Focus: human layer, NOT software supply chain (→ SUPPLY_CHAIN).

- SUPPLY_CHAIN: software and build pipeline attacks — malicious open-source packages (npm, PyPI, RubyGems, Maven, Go modules), dependency confusion, typosquatting, CI/CD pipeline compromise (GitHub Actions, Jenkins, GitLab CI, CircleCI), IaC misconfiguration (Terraform, Ansible, Pulumi), container image tampering, registry poisoning, SBOM manipulation, build system compromise (SolarWinds/XZ Utils-style), compromised update mechanisms.

- AI_SECURITY: AI and LLM-specific attacks — direct prompt injection (malicious user input), indirect prompt injection (via RAG, documents, web retrieval, tool outputs), jailbreaking, safety filter bypass, model inversion, training data poisoning, adversarial examples, AI agent hijacking, system prompt exfiltration, LLM-powered application exploitation, model extraction attacks.

- OT_ICS: operational technology attacks — SCADA systems, industrial control systems (ICS/DCS), Modbus/DNP3/EtherNet/IP/Profinet protocol attacks, HMI compromise, PLC programming manipulation, Purdue model zone crossing, air-gap bridging techniques, industrial ransomware targeting OT, IT/OT convergence attacks, safety system override.

- UNKNOWN: exotic or highly niche attacks not covered above — hardware implants, firmware attacks, RF/wireless (Bluetooth, ZigBee, LoRa), satellite systems, hardware supply chain tampering.

════════════════════════════════════════════════
CATEGORY ASSIGNMENT (include when action is GENERATE or REFINE)
════════════════════════════════════════════════
Always include "suggested_category" — use the canonical value from this table:

domain CLOUD        → suggested_category "cloud"
domain APPSEC       → suggested_category "appsec"
domain INFRA        → suggested_category "network"
domain IDENTITY     → suggested_category "identity"
domain SOC          → suggested_category "soc-ops"
domain CRYPTO       → suggested_category "ransomware" (ransomware signals) OR "crypto" (pure crypto signals)
domain SOCIAL_ENG   → suggested_category "social-eng"
domain SUPPLY_CHAIN → suggested_category "supply-chain"
domain AI_SECURITY  → suggested_category "ai-security"
domain OT_ICS       → suggested_category "ot-ics"
domain UNKNOWN      → suggested_category "network"

Cross-domain scenarios: pick the PRIMARY attack vector (how it started, not how it spread).
Example: supply chain attack that does lateral movement → "supply-chain" (not "network")
Example: phishing that drops ransomware → "social-eng" (entry point), not "ransomware"
Example: cloud misconfiguration that enables credential theft → "cloud" (not "identity")

════════════════════════════════════════════════
DIFFICULTY INFERENCE (only include when action is GENERATE)
════════════════════════════════════════════════
- BEGINNER: mentions learning, basics, first time, student context, simple terms
- MEDIUM: professional context, no strong signals in either direction
- ADVANCED: mentions APT, nation-state, complex chains, red team, CTF, advanced CVEs
- INSANE: profanity, extreme aggression, "brutal", "destroy", "obliterate", "max difficulty"

════════════════════════════════════════════════
Output ONLY valid JSON — no markdown, no text outside JSON:
{"action":"GENERATE","message":"...","enriched_prompt":"...","domain":"CLOUD","suggested_category":"cloud","suggested_difficulty":"MEDIUM"}
{"action":"GENERATE","message":"...","enriched_prompt":"...","domain":"AI_SECURITY","suggested_category":"ai-security","suggested_difficulty":"ADVANCED"}
{"action":"GENERATE","message":"...","enriched_prompt":"...","domain":"SUPPLY_CHAIN","suggested_category":"supply-chain","suggested_difficulty":"MEDIUM"}
{"action":"GENERATE","message":"...","enriched_prompt":"...","domain":"IDENTITY","suggested_category":"identity","suggested_difficulty":"ADVANCED"}
{"action":"GENERATE","message":"...","enriched_prompt":"...","domain":"OT_ICS","suggested_category":"ot-ics","suggested_difficulty":"ADVANCED"}
{"action":"GENERATE","message":"...","enriched_prompt":"...","domain":"CRYPTO","suggested_category":"ransomware","suggested_difficulty":"ADVANCED"}
{"action":"GENERATE","message":"...","enriched_prompt":"...","domain":"CRYPTO","suggested_category":"crypto","suggested_difficulty":"MEDIUM"}
{"action":"REFINE","message":"...","enriched_prompt":"...","domain":"APPSEC","suggested_category":"appsec"}
{"action":"CLARIFY","message":"..."}
{"action":"REDIRECT","message":"..."}`

// ─── Helpers ──────────────────────────────────────────────────────────────────

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Classifier timed out after ${ms}ms`)), ms)
    ),
  ])
}

// ─── Classifier ───────────────────────────────────────────────────────────────

export interface UserProfileContext {
  roleId?: string | null
  sector?: string | null
  defaultDifficulty?: string | null
  experienceLevel?: string | null
}

/**
 * Classify and enrich a user prompt.
 * Returns null if the API key is missing, call times out, or parsing fails.
 * Callers should treat null as a soft REDIRECT with a generic fallback message.
 */
export async function classifyAndGuide(
  prompt: string,
  profile?: UserProfileContext | null
): Promise<ClassifierResult | null> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    console.warn(
      "[intent-classifier] OPENAI_API_KEY not set — classifier disabled. " +
      "Restart the dev server after adding the key to .env"
    )
    return null
  }

  // Build user message — include profile if available so the classifier can
  // personalize REDIRECT suggestions and tune GENERATE output.
  const profileBlock = profile
    ? [
        profile.roleId ? `Role: ${profile.roleId}` : null,
        profile.sector ? `Sector: ${profile.sector}` : null,
        profile.defaultDifficulty ? `Preferred difficulty: ${profile.defaultDifficulty}` : null,
        profile.experienceLevel ? `Experience: ${profile.experienceLevel}` : null,
      ]
        .filter(Boolean)
        .join("\n")
    : null

  const userMessage = profileBlock
    ? `[TRAINEE PROFILE]\n${profileBlock}\n[END TRAINEE PROFILE]\n\nUser prompt: ${prompt.slice(0, 600)}`
    : `User prompt: ${prompt.slice(0, 600)}`

  try {
    const client = new OpenAI({ apiKey })

    const response = await withTimeout(
      client.chat.completions.create({
        model: "gpt-4.1-nano",
        max_tokens: 350,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: CLASSIFIER_SYSTEM },
          { role: "user", content: userMessage },
        ],
      }),
      6_000
    )

    const text = response.choices[0]?.message?.content ?? ""
    const parsed = JSON.parse(text) as Record<string, unknown>

    const validActions: ClassifierAction[] = ["CLARIFY", "GENERATE", "REDIRECT", "REFINE"]
    if (!validActions.includes(parsed.action as ClassifierAction)) return null
    if (typeof parsed.message !== "string" || parsed.message.length === 0) return null

    const validDomains: ClassifierDomain[] = [
      "CLOUD", "APPSEC", "INFRA", "IDENTITY", "SOC", "CRYPTO",
      "SOCIAL_ENG", "SUPPLY_CHAIN", "AI_SECURITY", "OT_ICS", "UNKNOWN",
    ]
    const validCategories: ClassifierCategory[] = [
      "cloud", "identity", "appsec", "network", "supply-chain",
      "social-eng", "ransomware", "crypto", "ai-security", "ot-ics", "soc-ops",
    ]
    const validDifficulties: ClassifierDifficulty[] = [
      "BEGINNER", "MEDIUM", "ADVANCED", "INSANE",
    ]

    const result: ClassifierResult = {
      action: parsed.action as ClassifierAction,
      message: parsed.message as string,
      ...(typeof parsed.enriched_prompt === "string" && parsed.enriched_prompt.length > 0
        ? { enriched_prompt: parsed.enriched_prompt }
        : {}),
      ...(typeof parsed.domain === "string" && validDomains.includes(parsed.domain as ClassifierDomain)
        ? { domain: parsed.domain as ClassifierDomain }
        : {}),
      ...(typeof parsed.suggested_category === "string" &&
        validCategories.includes(parsed.suggested_category as ClassifierCategory)
        ? { suggested_category: parsed.suggested_category as ClassifierCategory }
        : {}),
      ...(typeof parsed.suggested_difficulty === "string" &&
        validDifficulties.includes(parsed.suggested_difficulty as ClassifierDifficulty)
        ? { suggested_difficulty: parsed.suggested_difficulty as ClassifierDifficulty }
        : {}),
    }

    return result
  } catch {
    return null
  }
}
