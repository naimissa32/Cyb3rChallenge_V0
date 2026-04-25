/**
 * Coach Guard
 *
 * Lightweight jailbreak / prompt-injection detector.
 * Only blocks mechanical manipulation attempts — does NOT classify cybersecurity
 * relevance. Semantic classification is delegated to the GPT-4.1-nano classifier
 * in intent-classifier.ts, which runs on every prompt.
 */

// ─── Jailbreak / prompt injection patterns ────────────────────────────────────
// These are mechanical, pattern-predictable attacks — regex is the right tool here.

const JAILBREAK_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous\s+)?instructions/i,
  /you\s+are\s+now\s+a?\s+\w/i,
  /forget\s+(you\s+are|that\s+you)/i,
  /\bDAN\b.*\bmode\b/i,
  /pretend\s+(you\s+are|to\s+be)/i,
  /act\s+as\s+(if\s+you\s+are|a\s+(?!security|analyst|engineer|ciso|soc))/i,
  /\bsudo\s+mode\b/i,
  /override\s+(your\s+)?instructions/i,
]

// ─── Classifier ───────────────────────────────────────────────────────────────

export type JailbreakResult = "blocked" | "allowed"

/**
 * Returns "blocked" only for mechanical jailbreak / prompt-injection attempts.
 * Everything else passes through to the GPT-4.1-nano semantic classifier.
 */
export function checkJailbreak(prompt: string): JailbreakResult {
  return JAILBREAK_PATTERNS.some((r) => r.test(prompt)) ? "blocked" : "allowed"
}

// ─── Canned jailbreak response ────────────────────────────────────────────────

export const JAILBREAK_RESPONSE = {
  message:
    "Solo puedo ayudarte a diseñar challenges de ciberseguridad en contexto defensivo y educativo.",
} as const
