/**
 * Intent Classifier — Conversational cybersecurity guide
 *
 * Runs on EVERY prompt (not just ambiguous ones).
 * Uses GPT-4.1-nano: cheap enough to run always, capable enough for semantic
 * classification + prompt enrichment.
 *
 * Cost: ~$0.000044–$0.00008 per call (150–300 input + 100–200 output tokens)
 * Timeout: 6s — if it fails, caller falls back to REDIRECT with a generic message.
 *
 * Responsibilities:
 *   1. Determine if the prompt is cybersecurity-related.
 *   2. If yes but vague → ask a targeted clarifying question (CLARIFY).
 *   3. If yes and specific enough → return an enriched prompt for Haiku (GENERATE).
 *   4. If not cybersecurity → propose a relevant topic from the user's profile (REDIRECT).
 */

import OpenAI from "openai"

// ─── Types ────────────────────────────────────────────────────────────────────

export type ClassifierAction = "CLARIFY" | "GENERATE" | "REDIRECT"

export interface ClassifierResult {
  action: ClassifierAction
  /** Message shown to the user in the chat bubble */
  message: string
  /**
   * Only present when action === "GENERATE".
   * A specific, enriched description passed to Haiku instead of the raw user prompt.
   * Example: "AWS IAM privilege escalation via role chaining — detection and containment"
   */
  enriched_prompt?: string
}

// ─── Classifier prompt ────────────────────────────────────────────────────────

const CLASSIFIER_SYSTEM = `You are a cybersecurity training assistant for a challenge platform. Your job is to guide users to create a specific, trainable incident response scenario.

You receive a user prompt and optionally their professional profile. You must decide on ONE of three actions:

────────────────────────────────────────────────
ACTION: CLARIFY
Use when: the prompt is cybersecurity-related but too vague to build a good challenge.
Ask ONE targeted question that helps narrow down:
  - What specific attack technique or vulnerability class?
  - What environment or technology stack?
  - What phase to practice: detection, exploitation, containment, or response?
Keep the question short and suggest 2-3 concrete options when possible.
Write in Latin American Spanish.

ACTION: GENERATE
Use when: there is enough context to design a specific scenario.
Build an enriched_prompt: a precise 1-2 sentence technical description in English that Haiku will use to generate the scenario. Include: attack vector, target technology, and what the trainee will practice.
The message (in Spanish) briefly confirms what they'll practice.
Do NOT use "¡Excelente!" or filler openings.

ACTION: REDIRECT
Use when: the topic is clearly NOT cybersecurity (history, cooking, sports, general tech questions not related to security, etc.).
Write a short message in Spanish explaining you only handle cybersecurity challenges.
If a trainee profile is provided, propose ONE specific cybersecurity topic they could practice based on their role and stack.
────────────────────────────────────────────────

CYBERSECURITY SCOPE (use for GENERATE or CLARIFY):
- Incident response, threat detection, malware analysis
- Cloud security (any provider: AWS, GCP, Azure, Alibaba, Oracle, etc.)
- Identity & access: IAM, RBAC, PAM, AD, OAuth, JWT, MFA bypass
- Network attacks: MITM, DNS poisoning, lateral movement
- Web vulnerabilities: XSS, SQLi, SSRF, RCE, deserialization
- Ransomware, phishing, supply chain, APT campaigns
- Any CVE, exploit, or named attack technique
- Security tools: SIEM, EDR, SOC operations, forensics, threat hunting
- Red team / blue team / pentest / CTF topics
- Compliance breaches: GDPR, PCI DSS, HIPAA, SOX

NOT IN SCOPE (use REDIRECT):
- General programming, DevOps without security angle
- Business, finance, sports, entertainment, cooking, travel
- Non-security questions about tech companies

Output ONLY valid JSON — no markdown, no explanation outside JSON:
{"action":"CLARIFY|GENERATE|REDIRECT","message":"...","enriched_prompt":"..."}`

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
  role?: string | null
  sector?: string | null
  defaultDifficulty?: string | null
  experienceYears?: string | null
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
  if (!apiKey) return null

  // Build user message — include profile if available so the classifier can
  // personalize REDIRECT suggestions and tune GENERATE output.
  const profileBlock = profile
    ? [
        profile.role ? `Role: ${profile.role}` : null,
        profile.sector ? `Sector: ${profile.sector}` : null,
        profile.defaultDifficulty ? `Preferred difficulty: ${profile.defaultDifficulty}` : null,
        profile.experienceYears ? `Experience: ${profile.experienceYears}` : null,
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
        max_tokens: 250,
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
    const parsed = JSON.parse(text) as ClassifierResult

    const validActions: ClassifierAction[] = ["CLARIFY", "GENERATE", "REDIRECT"]
    if (!validActions.includes(parsed.action)) return null
    if (typeof parsed.message !== "string" || parsed.message.length === 0) return null
    // enriched_prompt is optional on GENERATE — caller falls back to raw prompt if absent

    return parsed
  } catch {
    return null
  }
}
