/**
 * API Route: POST /api/simulation/refine
 *
 * Uses Claude Haiku to help the user refine their simulation prompt.
 * Returns a suggested topic + conversational message in Spanish.
 */

import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import Anthropic from "@anthropic-ai/sdk"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"

const ENDPOINT = "/api/simulation/refine"
const HAIKU_MODEL = "claude-haiku-4-5-20251001"
const MAX_TOKENS = 600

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

const SYSTEM_PROMPT = `You are a cybersecurity coaching assistant helping users create incident response training scenarios. Your tone is warm, encouraging, and solution-oriented — like a mentor who makes things easy.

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
- Broad input "AWS vulnerabilities" → "¡AWS tiene muchos escenarios interesantes! Te sugiero alguno de estos:\n\n• **SSRF en EC2** — robo de credenciales vía metadata service\n• **S3 bucket público** — exposición de datos sensibles por misconfiguration\n• **Escalada de privilegios IAM** — un atacante encadena roles para llegar a admin\n\n¿Cuál te llama más la atención? También podés decirme si tenés otra idea."
- Broad input "phishing" → "¡Phishing es un clásico! Podemos ir por alguno de estos caminos:\n\n• **Spear phishing a ejecutivos** — BEC con ingeniería social dirigida\n• **Credential harvesting** — landing page falsa que roba credenciales corporativas\n• **Phishing + malware** — documento adjunto con macro que instala RAT\n\n¿Cuál preferís?"

SPECIAL CASE — Threat Feed news (input starts with "[THREAT_FEED_CONTEXT]"):
When the user arrives from a news article, they already chose a specific threat. Your job is to give them a comprehensive briefing that makes them excited to train. Structure your response in this exact order:

1. **Welcome + news reference** (1 sentence): Reference the specific news they picked positively
2. **Attack techniques** (2-3 sentences): Explain what attack patterns/techniques are behind this incident — name them specifically (e.g., Remote Code Execution, privilege escalation, lateral movement, SSRF, credential theft). If CVEs are provided, mention them and what they enable.
3. **What you'll practice** (2-3 sentences): Be concrete about what the challenge will train: detection, investigation, containment, or eradication. Mention specific skills they'll develop.
4. **Reassurance** (1 sentence): The challenge trains attack patterns and response techniques — not the exact incident. What matters is understanding the "how" and "why".
5. **Confidence** (1 sentence): "El challenge te guía paso a paso — no necesitás conocimiento previo del incidente."

IMPORTANT: The message should be 5-8 sentences total. Be specific about techniques, not generic. The user should finish reading and think "now I understand what I'm about to learn."

Always infer and provide suggestedRole, suggestedSector, and suggestedDifficulty for Threat Feed items.

Example for "F5 BIG-IP DoS Flaw Upgraded to Critical RCE, Now Exploited in the Wild (CVE-2025-53521)":
"¡Excelente elección! Esta vulnerabilidad en F5 BIG-IP es crítica y está siendo explotada activamente.\n\nDetrás de este incidente hay una técnica de **Remote Code Execution (RCE)** donde una falla que inicialmente parecía un simple DoS fue reclasificada como ejecución remota de código. Los atacantes están explotando **CVE-2025-53521** para tomar control completo de dispositivos de red que manejan tráfico crítico.\n\nEn este challenge vas a practicar cómo **detectar indicadores de compromiso** en dispositivos de red, **investigar el alcance del ataque** analizando logs y conexiones sospechosas, y **contener la amenaza** antes de que el atacante se mueva lateralmente.\n\nNo vamos a recrear el incidente exacto — lo importante es que entrenes los patrones de ataque y entiendas cómo responder ante cualquier RCE en infraestructura de red.\n\nEl challenge te guía paso a paso — no necesitás conocimiento previo del incidente."

Language: Respond in Latin American Spanish. Technical terms (CVEs, cloud services, protocols, attack names) stay in English.

Respond ONLY with valid JSON in this exact structure (no markdown, no extra text):
{
  "message": "Your coaching response in Spanish — acknowledge + suggest options or validate",
  "refinedTopic": "Specific English topic for the scenario generator (always provide your best suggestion)",
  "suggestedRole": "ciso" | "security-engineer" | "soc-analyst" | "student",
  "suggestedSector": "Industry sector string",
  "suggestedDifficulty": "easy" | "medium" | "hard"
}

Omit suggestedRole, suggestedSector, and suggestedDifficulty if not clearly implied.`

export async function POST(req: NextRequest): Promise<NextResponse> {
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

  const { prompt, messages } = parsed.data

  const rawKey = process.env.ANTHROPIC_API_KEY_2 ?? process.env.ANTHROPIC_API_KEY
  if (!rawKey) {
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "AI service not configured"),
      { status: 500 }
    )
  }

  const cleanKey = rawKey.trim().replace(/^['"]|['"]$/g, "")
  const anthropic = new Anthropic({ apiKey: cleanKey })

  // Build conversation: initial user prompt + history
  const isFromThreatFeed = prompt.startsWith("[THREAT_FEED_CONTEXT]")
  const firstMessage = isFromThreatFeed
    ? prompt  // Pass through as-is so system prompt recognizes the tag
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
      throw new Error("Empty response from AI")
    }

    // Extract JSON from response (Claude sometimes wraps it in markdown)
    const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error("Invalid AI response format")

    const raw = JSON.parse(jsonMatch[0]) as Record<string, unknown>

    const validRoles = ["ciso", "security-engineer", "soc-analyst", "student"] as const
    type ValidRole = typeof validRoles[number]

    const result: RefineResult = {
      message: typeof raw.message === "string" ? raw.message : "¿Podés darme más detalles sobre el escenario?",
      refinedTopic: typeof raw.refinedTopic === "string" ? raw.refinedTopic : prompt,
      ...(typeof raw.suggestedRole === "string" && validRoles.includes(raw.suggestedRole as ValidRole)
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
