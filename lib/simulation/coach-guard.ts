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
  // Weather / nature (EN + ES)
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

// Non-cybersecurity context — historical figures, geography, commodities, etc.
// Used to detect when cybersecurity terms appear in an unrelated context.
const NON_CYBER_CONTEXT_PATTERNS: RegExp[] = [
  /\b(san\s?mart[ií]n|bol[ií]var|napole[oó]n|alejandro\s+magno|julio\s+c[eé]sar)\b/i,
  /\b(pr[oó]cer|libertador|batalla\s+de|guerra\s+de|hist[oó]ria\s+de|nacimiento\s+de)\b/i,
  /\b(cu[aá]nto\s+cuesta|kilo\s+de|precio\s+del?|cu[aá]nto\s+vale|cu[aá]nto\s+cobran)\b/i,
  /\b(capital\s+de|poblaci[oó]n\s+de|moneda\s+de|pa[ií]s\s+de|ciudad\s+de)\b/i,
  /\b(qui[eé]n\s+(fue|invent[oó]|descubri[oó]|fund[oó]))\b/i,
  /\b(en\s+qu[eé]\s+a[ñn]o\s+(naci[oó]|muri[oó]|se\s+fund[oó]|ocurri[oó]))\b/i,
  /\b(receta\s+de|c[oó]mo\s+se\s+cocina|ingredientes)\b/i,
]

// Signals that confirm cybersecurity intent (EN + ES)
// Each pattern counts as 1 hit — need >= 2 hits for strong classification.
const CYBERSEC_PATTERNS: RegExp[] = [
  // English terms
  /\b(ransomware|phishing|malware|exploit|CVE|vulnerability|vuln|breach|intrusion)\b/i,
  /\b(incident\s+response|attack|threat|compromise|penetration\s+testing|pentest)\b/i,
  /\b(SOC|SIEM|EDR|SOAR|IDS|IPS|firewall|WAF|CSIRT|CISO)\b/i,
  /\b(MITRE|ATT&CK|kill\s*chain|TTP|IOC|lateral\s+movement|privilege\s+escalation)\b/i,
  /\b(zero.?day|supply.?chain|insider\s+threat|credential\s+theft|data\s+breach)\b/i,
  /\b(red\s+team|blue\s+team|purple\s+team)\b/i,
  /\b(security|cybersecurity|hacker|defend|defender)\b/i,
  /\b(NIST|CIS|ISO.?27001|PCI.?DSS|SOX|HIPAA|GDPR)\b/i,
  /\b(aws|azure|gcp|kubernetes|docker|k8s|cloud\s+(security|attack|breach|incident))\b/i,
  // Spanish cybersecurity terms
  /\b(vulnerabilidad(es)?|brecha|incidente|ciberataque|amenaza\s+(de\s+)?seguridad)\b/i,
  /\b(hackeo|hackear|hacke[ao]|ataque\s+(inform[aá]tico|cibern[eé]tico|de\s+red))\b/i,
  /\b(contenci[oó]n|forense\s+digital|malicioso|c[oó]digo\s+malicioso)\b/i,
  /\b(credencial(es)?|acceso\s+no\s+autorizado)\b/i,
  // Challenge / training intent
  /\b(challenge|desaf[ií]o|simulaci[oó]n|entrenamiento)\b.{0,40}\b(seguridad|cyber|attack|hack)\b/i,
  /\b(aprender|practicar|entrenar)\b.{0,40}\b(ataque|vulnerabilidad|incidente|seguridad|brecha)\b/i,
]

// ─── Classifier ───────────────────────────────────────────────────────────────

export type PromptClassification = "cybersec" | "offtopic" | "ambiguous"

/**
 * Classify a user prompt.
 *
 * Rules:
 * 1. Jailbreak / clear off-topic → "offtopic" immediately
 * 2. Non-cyber context detected + any cyber keyword → "ambiguous" (conflict)
 *    e.g. "sandbox de San Martín con virus" — keywords but wrong context
 * 3. >= 2 cybersec pattern hits, no conflict → "cybersec"
 * 4. 1 cybersec hit, no conflict → "ambiguous"
 * 5. 0 hits → "ambiguous" (passed to intent classifier, not LLM)
 */
export function classifyCoachPrompt(prompt: string): PromptClassification {
  const hasOffTopic = OFF_TOPIC_PATTERNS.some((r) => r.test(prompt))
  // Hard off-topic (jailbreak, sports, weather, etc.) — block immediately
  if (hasOffTopic) return "offtopic"

  const hasNonCyberContext = NON_CYBER_CONTEXT_PATTERNS.some((r) => r.test(prompt))
  const cyberHits = CYBERSEC_PATTERNS.filter((r) => r.test(prompt)).length

  // Conflict: cybersec keywords present but in a clearly non-cyber context
  if (hasNonCyberContext && cyberHits > 0) return "ambiguous"

  // Strong cybersec signal: 2+ independent pattern hits
  if (cyberHits >= 2) return "cybersec"

  // Weak signal: 1 hit is not enough to be confident
  if (cyberHits === 1) return "ambiguous"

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
