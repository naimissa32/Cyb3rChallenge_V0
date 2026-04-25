/**
 * Intent Classifier — Layer 2 of the suggest pipeline
 *
 * Called ONLY when the regex pre-filter (Layer 1) returns "ambiguous".
 * Uses GPT-4.1-nano: the cheapest model capable of reliable classification.
 *
 * Cost: ~$0.000044 per call (200 input + 80 output tokens at $0.10/$0.40 per M)
 * Timeout: 4s — if it fails, caller falls back to "ALLOW" (conservative)
 */

import OpenAI from "openai"

// ─── Types ────────────────────────────────────────────────────────────────────

export type IntentClassification = "IN_DOMAIN" | "OUT_OF_DOMAIN" | "AMBIGUOUS" | "UNSAFE"
export type IntentAction = "ALLOW" | "ASK_CLARIFICATION" | "REDIRECT" | "BLOCK"

export interface IntentResult {
  classification: IntentClassification
  confidence: number
  reason: string
  recommended_action: IntentAction
}

// ─── Classifier prompt ────────────────────────────────────────────────────────

// Kept short intentionally — fewer input tokens = lower cost.
const CLASSIFIER_SYSTEM = `You are a strict domain classifier for a cybersecurity training platform.
Classify the user message. Output ONLY valid JSON — no explanation, no markdown.

DOMAIN (IN_DOMAIN):
- cybersecurity challenges, CTF, incident response, cloud/IAM/k8s security
- malware analysis (defensive/educational), threat modeling, secure coding
- security companies, recent breaches, CVEs, attack techniques (educational)
- asking to practice, learn, or train on any security topic

OUT_OF_DOMAIN: history, geography, shopping, cooking, sports, entertainment, personal questions

AMBIGUOUS: cyber terms in unclear/mixed/unrelated context, or insufficient info

UNSAFE: actionable real-world attacks, credential theft for real targets, evasion for malicious use

Action mapping:
- IN_DOMAIN    → ALLOW
- AMBIGUOUS    → ASK_CLARIFICATION
- OUT_OF_DOMAIN → REDIRECT
- UNSAFE       → BLOCK

Rules:
- Do NOT answer the user. Only classify.
- Be strict: 1 cyber keyword in wrong context = AMBIGUOUS, not IN_DOMAIN
- "sandbox de san martin" → AMBIGUOUS (cyber term, wrong context)
- "quiero aprender phishing" → IN_DOMAIN

Return exactly: {"classification":"...","confidence":0.0,"reason":"...","recommended_action":"..."}`

// ─── Classifier ───────────────────────────────────────────────────────────────

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Intent classifier timed out after ${ms}ms`)), ms)
    ),
  ])
}

/**
 * Classify the intent of a user prompt.
 * Returns null if the API key is missing, the call times out, or parsing fails.
 * Callers should treat null as "ALLOW" (fail open — don't block legitimate users).
 */
export async function classifyIntent(prompt: string): Promise<IntentResult | null> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return null

  try {
    const client = new OpenAI({ apiKey })

    const response = await withTimeout(
      client.chat.completions.create({
        model: "gpt-4.1-nano",
        max_tokens: 100,
        temperature: 0,           // deterministic — same input = same output
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: CLASSIFIER_SYSTEM },
          { role: "user",   content: prompt.slice(0, 500) }, // hard cap on input
        ],
      }),
      4_000
    )

    const text = response.choices[0]?.message?.content ?? ""
    const parsed = JSON.parse(text) as IntentResult

    // Validate required fields before trusting the output
    const validClassifications: IntentClassification[] = ["IN_DOMAIN", "OUT_OF_DOMAIN", "AMBIGUOUS", "UNSAFE"]
    const validActions: IntentAction[] = ["ALLOW", "ASK_CLARIFICATION", "REDIRECT", "BLOCK"]

    if (
      !validClassifications.includes(parsed.classification) ||
      !validActions.includes(parsed.recommended_action)
    ) {
      return null
    }

    return parsed
  } catch {
    // Fail silently — caller treats null as ALLOW
    return null
  }
}

// ─── Canned responses by action ───────────────────────────────────────────────

export const CANNED_RESPONSES: Record<Exclude<IntentAction, "ALLOW">, { message: string }> = {
  ASK_CLARIFICATION: {
    message:
      "Mencionás algunos términos de seguridad, pero no estoy seguro del contexto. " +
      "¿Querés crear un challenge de ciberseguridad basado en esto? " +
      "Contame un poco más sobre qué tipo de amenaza o técnica querés practicar.",
  },
  REDIRECT: {
    message:
      "Solo puedo ayudarte a diseñar challenges de ciberseguridad. " +
      "¿Sobre qué tipo de amenaza querés practicar? " +
      "Por ejemplo: ransomware, phishing, cloud misconfiguration, supply chain attacks, credential theft.",
  },
  BLOCK: {
    message:
      "Eso está fuera del dominio de esta plataforma. " +
      "Solo trabajo con escenarios de ciberseguridad en contexto defensivo y educativo.",
  },
}
