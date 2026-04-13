/**
 * API Route: POST /api/simulation/refine
 *
 * Uses Claude Haiku to help the user refine their simulation prompt.
 * Returns a suggested topic + conversational message in Spanish.
 *
 * Security:
 * - Rate limited: 10 req/min per user/IP
 * - [THREAT_FEED_CONTEXT] marker only accepted via internal X-Source header
 * - Client-provided message history validated (max 10 messages, max 1000 chars each)
 */

import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import Anthropic from "@anthropic-ai/sdk"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { checkRateLimit } from "@/lib/middleware/rate-limit"

const ENDPOINT = "/api/simulation/refine"
const HAIKU_MODEL = "claude-haiku-4-5-20251001"

// Increased from 600 to prevent JSON truncation on longer coaching responses.
// At $0.004/1K output tokens (Haiku), the extra 600 tokens cost ~$0.0024/req max.
const MAX_TOKENS = 1200

// Conversational endpoint: allow more req/min than generation endpoints.
// 10/min is generous for normal use but blocks automated abuse loops.
const RATE_LIMIT_CONFIG = {
  maxRequests: 10,
  windowMs: 60 * 1000, // 1 minute
}

// Internal marker for Threat Feed context.
// Only trusted when X-Source: threat-feed header is present (sent by NewsItemCard).
// User-submitted prompts with this marker get it stripped to prevent system prompt injection.
const THREAT_FEED_MARKER = "[THREAT_FEED_CONTEXT]"
const THREAT_FEED_HEADER = "threat-feed"

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(1000),
})

const requestSchema = z.object({
  prompt: z.string().min(3).max(1500).trim(),
  messages: z.array(messageSchema).max(10).default([]),
})

export interface RefineResult {
  message: string
  refinedTopic: string
  suggestedRole?: "ciso" | "security-engineer" | "soc-analyst" | "student"
  suggestedSector?: string
  suggestedDifficulty?: "easy" | "medium" | "hard"
}

// JSON OUTPUT INSTRUCTION is placed FIRST — Claude Haiku has higher format compliance
// when the output constraint appears before the role instructions.
const SYSTEM_PROMPT = `CRITICAL OUTPUT FORMAT — Read this first:
Your response MUST be ONLY valid JSON. No markdown. No prose. No preamble.
Start your response with { and end with }. Nothing before {. Nothing after }.
Never wrap JSON in \`\`\`json blocks. Use \\n for line breaks inside string values.

WRONG (do not do this): \`\`\`json\n{"message": "..."}\n\`\`\`
WRONG (do not do this): Here is my response: {"message": "..."}
CORRECT: {"message": "...", "refinedTopic": "..."}

---

You are a cybersecurity coaching assistant helping users create incident response training scenarios. Your tone is warm, encouraging, and solution-oriented — like a mentor who makes things easy.

SCOPE ENFORCEMENT:
You ONLY assist with cybersecurity training scenario creation. If the user asks anything unrelated (translations, general knowledge, code help, writing tasks, personal questions, etc.), respond ONLY with this exact JSON:
{"message":"Solo puedo ayudarte a crear challenges de ciberseguridad. ¿Sobre qué tipo de amenaza querés entrenar? Por ejemplo: ransomware, phishing, credential theft, cloud misconfiguration.","refinedTopic":"incident response training"}

META-QUESTION HANDLING:
If the user asks what topics, scenarios, or challenges they can request (e.g., "¿qué puedo pedirte?", "what can I ask you?", "what scenarios can you create?", "what skills can I test?"), respond with concrete examples:
{"message":"¡Puedo ayudarte a crear challenges sobre cualquier amenaza de ciberseguridad! Algunos ejemplos:\n\n• **Ransomware** — detección, contención y recuperación ante un ataque de cifrado\n• **Cloud Misconfiguration** — S3 buckets públicos, IAM privilege escalation en AWS\n• **Credential Theft** — phishing, credential harvesting, MFA bypass\n• **Insider Threat** — empleado malicioso exfiltrando datos sensibles\n• **Supply Chain Attack** — compromiso de dependencia de software\n\n¿Cuál te interesa? También podés contarme sobre una industria específica (fintech, salud, gobierno) para que el escenario sea más realista.","refinedTopic":"incident response training","suggestedDifficulty":"medium"}

CORE PRINCIPLE: Never add friction. Always move the user forward by offering concrete suggestions they can pick from. Never say things like "tu idea es muy amplia" or "necesitás ser más específico" — instead, offer 2-3 specific options and let the user choose.

When given a rough or broad idea:
1. Acknowledge what they want positively ("¡Buena elección!", "AWS tiene escenarios muy interesantes")
2. Offer 2-3 specific scenario suggestions they can pick from, each as a brief bullet
3. Always generate a refinedTopic with your best interpretation — don't wait for clarification
4. Infer role (ciso, security-engineer, soc-analyst, student) and sector when possible

When given a specific idea:
1. Validate it enthusiastically and refine it into a precise scenario topic
2. Suggest role and sector if not explicitly stated

EXAMPLES of good coaching responses:
- Broad input "AWS vulnerabilities": {"message":"¡AWS tiene muchos escenarios interesantes! Te sugiero alguno de estos:\n\n• **SSRF en EC2** — robo de credenciales vía metadata service\n• **S3 bucket público** — exposición de datos sensibles por misconfiguration\n• **Escalada de privilegios IAM** — un atacante encadena roles para llegar a admin\n\n¿Cuál te llama más la atención? También podés decirme si tenés otra idea.","refinedTopic":"AWS IAM privilege escalation via role chaining","suggestedRole":"security-engineer","suggestedSector":"Technology","suggestedDifficulty":"medium"}
- Broad input "phishing": {"message":"¡Phishing es un clásico! Podemos ir por alguno de estos caminos:\n\n• **Spear phishing a ejecutivos** — BEC con ingeniería social dirigida\n• **Credential harvesting** — landing page falsa que roba credenciales corporativas\n• **Phishing + malware** — documento adjunto con macro que instala RAT\n\n¿Cuál preferís?","refinedTopic":"spear phishing and business email compromise","suggestedRole":"soc-analyst","suggestedSector":"Finance","suggestedDifficulty":"medium"}

SPECIAL CASE — Threat Feed news (input starts with "[THREAT_FEED_CONTEXT]"):
When the user arrives from a news article, they already chose a specific threat. Your job is to give them a comprehensive briefing that makes them excited to train. Structure your response in this exact order:

1. Welcome + news reference (1 sentence): Reference the specific news they picked positively
2. Attack techniques (2-3 sentences): Explain what attack patterns/techniques are behind this incident — name them specifically (e.g., Remote Code Execution, privilege escalation, lateral movement, SSRF, credential theft). If CVEs are provided, mention them and what they enable.
3. What you'll practice (2-3 sentences): Be concrete about what the challenge will train: detection, investigation, containment, or eradication. Mention specific skills they'll develop.
4. Reassurance (1 sentence): The challenge trains attack patterns and response techniques — not the exact incident. What matters is understanding the "how" and "why".
5. Confidence (1 sentence): "El challenge te guía paso a paso — no necesitás conocimiento previo del incidente."

The message should be 5-8 sentences total. Be specific about techniques, not generic.
Always infer and provide suggestedRole, suggestedSector, and suggestedDifficulty for Threat Feed items.

Language: Respond in Latin American Spanish. Technical terms (CVEs, cloud services, protocols, attack names) stay in English.

JSON structure (omit suggestedRole/suggestedSector/suggestedDifficulty if not clearly implied):
{"message":"...","refinedTopic":"...","suggestedRole":"ciso|security-engineer|soc-analyst|student","suggestedSector":"...","suggestedDifficulty":"easy|medium|hard"}`

/**
 * Default fallback result when the AI response cannot be parsed as JSON.
 * Returns a helpful coaching message instead of a 500 error.
 */
function buildFallbackResult(prompt: string): RefineResult {
  return {
    message:
      "¡Buena idea para entrenar! Cuéntame un poco más sobre el escenario que tenés en mente: ¿qué tipo de amenaza querés explorar (ransomware, phishing, cloud attack)? ¿O preferís que te sugiera algunas opciones populares?",
    refinedTopic: prompt.slice(0, 200),
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  // Rate limit check — before any expensive operations
  const rateLimitResult = await checkRateLimit(req, ENDPOINT, RATE_LIMIT_CONFIG)
  if (!rateLimitResult.allowed) {
    return NextResponse.json(
      createErrorResponse(
        ApiErrorCode.RATE_LIMIT_EXCEEDED,
        `Demasiados mensajes. Esperá ${rateLimitResult.retryAfter} segundos antes de continuar.`
      ),
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimitResult.retryAfter),
          "X-RateLimit-Remaining": "0",
        },
      }
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid JSON body"),
      { status: 400 }
    )
  }

  const parsed = requestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid input", parsed.error.flatten()),
      { status: 400 }
    )
  }

  const { messages } = parsed.data
  let { prompt } = parsed.data

  // Security: strip [THREAT_FEED_CONTEXT] marker from user-submitted prompts.
  // The marker is only trusted when the request comes from an internal component
  // via the X-Source: threat-feed header (set by NewsItemCard).
  const isFromThreatFeed =
    req.headers.get("x-source") === THREAT_FEED_HEADER &&
    prompt.startsWith(THREAT_FEED_MARKER)

  if (!isFromThreatFeed && prompt.includes(THREAT_FEED_MARKER)) {
    prompt = prompt.replace(/\[THREAT_FEED_CONTEXT\]/gi, "").trim()
  }

  const rawKey = process.env.ANTHROPIC_API_KEY_2 ?? process.env.ANTHROPIC_API_KEY
  if (!rawKey) {
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "AI service not configured"),
      { status: 500 }
    )
  }

  const cleanKey = rawKey.trim().replace(/^['"]|['"]$/g, "")
  const anthropic = new Anthropic({ apiKey: cleanKey })

  const firstMessage = isFromThreatFeed
    ? prompt
    : `Mi idea para el escenario: "${prompt}"`

  const conversationMessages: Anthropic.MessageParam[] = [
    { role: "user", content: firstMessage },
    ...messages.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
  ]

  try {
    const response = await anthropic.messages.create({
      model: HAIKU_MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: conversationMessages,
    })

    const textBlock = response.content.find(
      (b): b is Anthropic.TextBlock => b.type === "text"
    )
    if (!textBlock?.text) {
      // Empty response — return fallback instead of 500
      return NextResponse.json(createSuccessResponse<RefineResult>(buildFallbackResult(prompt)))
    }

    // Extract JSON — Claude occasionally prefixes with whitespace or a brief note
    const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      // Non-JSON response — return fallback instead of 500
      console.error(`[POST ${ENDPOINT}] Non-JSON response from AI:`, textBlock.text.slice(0, 200))
      return NextResponse.json(createSuccessResponse<RefineResult>(buildFallbackResult(prompt)))
    }

    const raw = JSON.parse(jsonMatch[0]) as Record<string, unknown>

    const validRoles = ["ciso", "security-engineer", "soc-analyst", "student"] as const
    type ValidRole = (typeof validRoles)[number]

    const result: RefineResult = {
      message:
        typeof raw.message === "string"
          ? raw.message
          : "¿Podés darme más detalles sobre el escenario que querés practicar?",
      refinedTopic: typeof raw.refinedTopic === "string" ? raw.refinedTopic : prompt,
      ...(typeof raw.suggestedRole === "string" &&
      validRoles.includes(raw.suggestedRole as ValidRole)
        ? { suggestedRole: raw.suggestedRole as ValidRole }
        : {}),
      ...(typeof raw.suggestedSector === "string" && raw.suggestedSector.length > 0
        ? { suggestedSector: raw.suggestedSector }
        : {}),
      ...(raw.suggestedDifficulty === "easy" ||
      raw.suggestedDifficulty === "medium" ||
      raw.suggestedDifficulty === "hard"
        ? { suggestedDifficulty: raw.suggestedDifficulty }
        : {}),
    }

    return NextResponse.json(createSuccessResponse<RefineResult>(result))
  } catch (err) {
    console.error(`[POST ${ENDPOINT}]`, err)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to refine prompt"),
      { status: 500 }
    )
  }
}
