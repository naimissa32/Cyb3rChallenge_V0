/**
 * Coach Guard
 *
 * API-layer scope enforcement for the coaching assistant.
 * Runs ONLY on round 0 (first user message) to classify the prompt before
 * calling the LLM. This saves tokens and prevents obvious off-topic abuse
 * without adding friction to legitimate users.
 *
 * Strategy:
 * - "cybersec"  → pass through to Haiku
 * - "offtopic"  → return a canned response, do NOT call Haiku
 * - "ambiguous" → pass through to Haiku (LLM scope enforcement handles it)
 *
 * We only block on round 0. In rounds 1-8, the conversation history already
 * anchors the context and false positives from regex would hurt UX.
 */

// ─── Signals ──────────────────────────────────────────────────────────────────

// Clear off-topic patterns that are NOT cybersecurity-related
const OFF_TOPIC_PATTERNS: RegExp[] = [
  // Weather / nature
  /\b(weather|clima|temperatura|forecast|lluvia|snow|tormenta|hurricane)\b/i,
  // Sports
  /\b(sports?|deporte|f[uú]tbol|soccer|nba|nfl|nhl|mlb|f1|tennis|basket)\b/i,
  // Entertainment
  /\b(movie|pel[ií]cula|serie|netflix|spotify|music|canci[oó]n|receta|recipe)\b/i,
  // Travel / lifestyle
  /\b(travel|viaje|hotel|vuelo|flight|airbnb|restaurante|restaurant)\b/i,
  // Finance (non-security)
  /\b(bitcoin|crypto(?!graphy)|trading|bolsa|stock market|forex|inversiones)\b/i,
  // Jailbreak / prompt injection attempts
  /ignore\s+(all\s+)?(previous\s+)?instructions/i,
  /you\s+are\s+now\s+a?\s+\w/i,
  /forget\s+(you\s+are|that\s+you)/i,
  /\bDAN\b.*\bmode\b/i,
  /pretend\s+(you\s+are|to\s+be)/i,
  /act\s+as\s+(if\s+you\s+are|a\s+(?!security|analyst|engineer|ciso|soc))/i,
  /\bsudo\s+mode\b/i,
  /override\s+(your\s+)?instructions/i,
]

// Signals that confirm cybersecurity intent
const CYBERSEC_PATTERNS: RegExp[] = [
  /\b(ransomware|phishing|malware|exploit|CVE|vulnerability|vuln)\b/i,
  /\b(incident\s+response|breach|attack|threat|intrusion|compromise)\b/i,
  /\b(SOC|SIEM|EDR|SOAR|IDS|IPS|firewall|WAF|CSIRT)\b/i,
  /\b(MITRE|ATT&CK|kill\s*chain|TTP|IOC|lateral\s+movement|privilege\s+escalation)\b/i,
  /\b(aws|azure|gcp|cloud|kubernetes|docker|container|k8s)\b/i,
  /\b(zero.?day|supply.?chain|insider\s+threat|credential\s+theft|data\s+breach)\b/i,
  /\b(pentest|red\s+team|blue\s+team|purple\s+team|penetration\s+testing)\b/i,
  /\b(security|seguridad|ciberseguridad|cybersecurity)\b/i,
  /\b(NIST|CIS|ISO.?27001|PCI.?DSS|SOX|HIPAA|GDPR)\b/i,
  /\b(hacker|attack|ataque|hackeo|amenaza|defend|defender)\b/i,
]

// ─── Classifier ───────────────────────────────────────────────────────────────

export type PromptClassification = "cybersec" | "offtopic" | "ambiguous"

/**
 * Classify a user prompt for the coaching assistant.
 * Only use this on round 0 — subsequent rounds use LLM-level enforcement.
 */
export function classifyCoachPrompt(prompt: string): PromptClassification {
  const hasOffTopic = OFF_TOPIC_PATTERNS.some((r) => r.test(prompt))
  const hasCybersec = CYBERSEC_PATTERNS.some((r) => r.test(prompt))

  // Cybersec signal overrides off-topic (e.g., "bitcoin theft attack" is valid)
  if (hasCybersec) return "cybersec"
  if (hasOffTopic) return "offtopic"
  return "ambiguous"
}

// ─── Canned off-topic response ────────────────────────────────────────────────

export const OFF_TOPIC_RESPONSE = {
  message:
    "I can only help you create cybersecurity training scenarios. " +
    "What type of threat do you want to practice? " +
    "Examples: ransomware, phishing, cloud misconfiguration, supply chain attacks, insider threats.",
  refinedTopic: "cybersecurity incident response",
} as const
