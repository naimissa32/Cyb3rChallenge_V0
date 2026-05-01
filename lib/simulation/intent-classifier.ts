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
 *   2. Detect domain: CLOUD, APPSEC, INFRA, SOC, CRYPTO, SOCIAL_ENG, UNKNOWN.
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
  | "SOC"
  | "CRYPTO"
  | "SOCIAL_ENG"
  | "UNKNOWN"

export type ClassifierDifficulty = "BEGINNER" | "MEDIUM" | "ADVANCED" | "INSANE"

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
- CLOUD: AWS, GCP, Azure, S3, EC2, Lambda, IAM, cloud-native, container registry, serverless
- APPSEC: XSS, SQLi, SSRF, RCE, deserialization, API security, JWT, OAuth, web vulns, mobile
- INFRA: Active Directory, LDAP, Kerberos, lateral movement, C2, network attacks, MITM, DNS
- SOC: SIEM, EDR, XDR, threat hunting, forensics, incident response, log analysis, malware triage
- CRYPTO: ransomware, encryption, key management, certificate attacks, cryptographic weaknesses
- SOCIAL_ENG: phishing, vishing, BEC, pretexting, supply chain, insider threat
- UNKNOWN: hardware attacks, IoT, OT/ICS, firmware, or anything outside the above categories

════════════════════════════════════════════════
DIFFICULTY INFERENCE (only include when action is GENERATE)
════════════════════════════════════════════════
- BEGINNER: mentions learning, basics, first time, student context, simple terms
- MEDIUM: professional context, no strong signals in either direction
- ADVANCED: mentions APT, nation-state, complex chains, red team, CTF, advanced CVEs
- INSANE: profanity, extreme aggression, "brutal", "destroy", "obliterate", "max difficulty"

════════════════════════════════════════════════
Output ONLY valid JSON — no markdown, no text outside JSON:
{"action":"GENERATE","message":"...","enriched_prompt":"...","domain":"CLOUD","suggested_difficulty":"MEDIUM"}
{"action":"REFINE","message":"...","enriched_prompt":"...","domain":"APPSEC"}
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
      "CLOUD", "APPSEC", "INFRA", "SOC", "CRYPTO", "SOCIAL_ENG", "UNKNOWN",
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
