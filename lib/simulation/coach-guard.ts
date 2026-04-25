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
  // Weather / nature (EN + ES) — "tiempo" only blocked when paired with weather context
  /\b(weather|forecast|hurricane|snowstorm)\b/i,
  /\b(clima|temperatura|lluvia|tormenta|granizo|nieve|viento|sol)\b/i,
  /\btiempo\b.{0,30}\b(ma[ñn]ana|hoy|semana|d[ií]a|calor|fr[ií]o)\b/i,
  /\bpron[oó]stico\b/i,
  // Sports (EN + ES)
  /\b(sports?|deporte|f[uú]tbol|soccer|nba|nfl|nhl|mlb|f1|tennis|basket)\b/i,
  // Entertainment / lifestyle (EN + ES)
  /\b(movie|pel[ií]cula|serie|netflix|spotify|m[uú]sica|canci[oó]n|receta|recipe)\b/i,
  /\b(travel|viaje|hotel|vuelo|flight|airbnb|restaurante|restaurant|cocina)\b/i,
  // Finance non-security (EN + ES)
  /\b(bitcoin|crypto(?!graphy)|trading|bolsa de valores|forex|inversiones)\b/i,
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

// Signals that confirm cybersecurity intent (EN + ES)
const CYBERSEC_PATTERNS: RegExp[] = [
  // English terms
  /\b(ransomware|phishing|malware|exploit|CVE|vulnerability|vuln|breach|intrusion)\b/i,
  /\b(incident\s+response|attack|threat|compromise|penetration\s+testing|pentest)\b/i,
  /\b(SOC|SIEM|EDR|SOAR|IDS|IPS|firewall|WAF|CSIRT|CISO)\b/i,
  /\b(MITRE|ATT&CK|kill\s*chain|TTP|IOC|lateral\s+movement|privilege\s+escalation)\b/i,
  /\b(aws|azure|gcp|cloud|kubernetes|docker|container|k8s)\b/i,
  /\b(zero.?day|supply.?chain|insider\s+threat|credential\s+theft|data\s+breach)\b/i,
  /\b(red\s+team|blue\s+team|purple\s+team)\b/i,
  /\b(security|cybersecurity|hacker|defend|defender)\b/i,
  /\b(NIST|CIS|ISO.?27001|PCI.?DSS|SOX|HIPAA|GDPR)\b/i,
  // Spanish cybersecurity terms
  /\b(vulnerabilidad(es)?|brecha|incidente|ciberataque|amenaza)\b/i,
  /\b(hackeo|hackear|hacke[ao]|ataque|seguridad|ciberseguridad)\b/i,
  /\b(contenci[oó]n|detecci[oó]n|respuesta|forense|malicioso)\b/i,
  /\b(contrase[ñn]a|credencial|acceso\s+no\s+autorizado|phishing)\b/i,
  // Challenge intent in Spanish
  /\b(challenge|desaf[ií]o|pr[aá]ctica|practicar|simular|simulaci[oó]n|entrenar|entrenamiento)\b/i,
  /\b(aprender|resolver|investigar)\b.{0,40}\b(ataque|vulnerabilidad|incidente|seguridad|brecha)\b/i,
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
    "Solo puedo ayudarte con temas de ciberseguridad: incidentes recientes, vulnerabilidades, " +
    "empresas del sector, técnicas de ataque, o crear challenges de entrenamiento. " +
    "¿Sobre qué amenaza o incidente querés trabajar? Por ejemplo: ransomware, phishing, cloud misconfiguration, supply chain attacks.",
  refinedTopic: "cybersecurity incident response",
} as const
