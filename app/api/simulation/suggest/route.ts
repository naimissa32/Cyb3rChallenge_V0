/**
 * API Route: POST /api/simulation/suggest
 *
 * V1 core flow: user prompt → 3-layer classification → Haiku suggestion → TEMA SUGERIDO
 *
 * Pipeline:
 *   Layer 1: regex pre-filter (classifyCoachPrompt) — free
 *   Layer 2: GPT-4.1-nano intent classifier — ~$0.000044, only on AMBIGUOUS
 *   Layer 3: optional Tavily/cache news enrichment — free (cache) or ~$0.008
 *   Layer 4: Claude Haiku suggestion — ~$0.004
 *
 * No sessions. No conversation history. One call per user prompt.
 */

import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import Anthropic from "@anthropic-ai/sdk"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { checkRateLimit } from "@/lib/middleware/rate-limit"
import { createClient } from "@/lib/supabase/server"
import { classifyCoachPrompt } from "@/lib/simulation/coach-guard"
import { classifyIntent, CANNED_RESPONSES } from "@/lib/simulation/intent-classifier"
import { researchWithTavily } from "@/lib/research/tavily-client"
import { fetchNews } from "@/lib/news/news-fetcher"
import type { NewsItem } from "@/types/news"
import { prisma } from "@/lib/db/client"

const ENDPOINT = "/api/simulation/suggest"
const HAIKU_MODEL = "claude-haiku-4-5-20251001"
const MAX_TOKENS = 400
const RATE_LIMIT_CONFIG = { maxRequests: 20, windowMs: 60 * 1000 }

// ─── Schema ───────────────────────────────────────────────────────────────────

const requestSchema = z.object({
  prompt: z.string().min(3).max(500).trim(),
})

// ─── Response type ────────────────────────────────────────────────────────────

export interface SuggestResult {
  message: string
  refinedTopic: string
  suggestedRole?: "ciso" | "security-engineer" | "soc-analyst" | "student"
  suggestedSector?: string
  suggestedDifficulty?: "easy" | "medium" | "hard"
  /** True when the prompt was blocked — no TEMA SUGERIDO should be shown */
  blocked?: boolean
}

// ─── System prompt ────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `CRITICAL: Output ONLY valid JSON. Start with { end with }. No markdown. No text before or after.

You are a cybersecurity challenge designer. Given a user's idea and their profile, design ONE specific incident response training scenario.

OUTPUT FORMAT:
{"message":"...","refinedTopic":"...","suggestedRole":"ciso|security-engineer|soc-analyst|student","suggestedSector":"...","suggestedDifficulty":"easy|medium|hard"}

RULES for message:
- 2-3 sentences in Latin American Spanish
- Briefly confirm what they'll practice (attack techniques + response skills)
- Be direct. No "¡Excelente elección!" or filler openings.
- Technical terms (CVEs, tools, protocols, services) stay in English within Spanish text.

RULES for refinedTopic:
- 15-25 words, specific and technical
- Transform vague input into a precise scenario
- BAD: "cloud security incident"
- GOOD: "AWS Lambda environment variable injection — secrets exfiltration detection and containment"
- If live threat intelligence is provided below, use it to make the topic accurate

RULES for suggestions:
- Use the trainee profile (role/sector/difficulty) to personalize. Infer if not provided.
- soc-analyst → focus on detection/investigation; security-engineer → technical response; ciso → risk/comms
- suggestedDifficulty: infer from topic complexity and user experience level`

// ─── News search helpers ──────────────────────────────────────────────────────

const NEWS_SEARCH_TRIGGERS: RegExp[] = [
  /\bCVE-\d{4}-\d+/i,
  /\b(2024|2025|2026)\b/,
  /\b(reciente|[uú]ltim[ao]|latest|recent|nueva?|new)\b/i,
  /\b(qu[eé]\s+pas[oó]|cu[aá]l\s+fue|what\s+happened)\b/i,
  /\b(vercel|cloudflare|crowdstrike|okta|microsoft|solarwinds|apache|cisco|fortinet|ivanti|moveit|palo\s*alto|juniper|aws|google|meta)\b/i,
]

function needsNewsSearch(prompt: string): boolean {
  return NEWS_SEARCH_TRIGGERS.some((r) => r.test(prompt))
}

function scoreRelevance(item: NewsItem, prompt: string): number {
  const keywords = prompt.toLowerCase().replace(/[^\w\s]/g, " ").split(/\s+/).filter((w) => w.length > 3)
  const text = `${item.title} ${item.summary}`.toLowerCase()
  return keywords.filter((kw) => text.includes(kw)).length
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse> {
  // Rate limit
  const rateLimitResult = await checkRateLimit(req, ENDPOINT, RATE_LIMIT_CONFIG)
  if (!rateLimitResult.allowed) {
    return NextResponse.json(
      createErrorResponse(
        ApiErrorCode.RATE_LIMIT_EXCEEDED,
        `Demasiadas solicitudes. Esperá ${rateLimitResult.retryAfter} segundos.`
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

  // Parse body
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

  const { prompt } = parsed.data

  // ── Layer 1: regex pre-filter ─────────────────────────────────────────────
  const l1 = classifyCoachPrompt(prompt)

  if (l1 === "offtopic") {
    return NextResponse.json(
      createSuccessResponse<SuggestResult>({
        message: CANNED_RESPONSES.REDIRECT.message,
        refinedTopic: "",
        blocked: true,
      })
    )
  }

  // ── Layer 2: intent classifier (only on ambiguous) ────────────────────────
  if (l1 === "ambiguous") {
    const l2 = await classifyIntent(prompt)

    // null = classifier failed → fail open (ALLOW)
    if (l2 && l2.recommended_action !== "ALLOW") {
      const canned = CANNED_RESPONSES[l2.recommended_action]
      return NextResponse.json(
        createSuccessResponse<SuggestResult>({
          message: canned.message,
          refinedTopic: "",
          blocked: true,
        })
      )
    }
  }

  // ── Auth (optional — enriches with user profile if authenticated) ─────────
  let userId: string | null = null
  try {
    const supabase = await createClient()
    if (supabase) {
      const { data: { user } } = await supabase.auth.getUser()
      userId = user?.id ?? null
    }
  } catch {
    // Non-fatal: continue without auth context
  }

  // ── Layer 3: news enrichment (parallel with profile fetch) ───────────────
  let intelContext = ""
  let userProfileContext = ""

  const [newsResult, userProfile] = await Promise.allSettled([
    needsNewsSearch(prompt)
      ? (async (): Promise<string> => {
          // Try cache first (free)
          const { items } = await fetchNews("All")
          const relevant = items
            .map((item) => ({ item, score: scoreRelevance(item, prompt) }))
            .filter(({ score }) => score >= 1)
            .sort((a, b) => b.score - a.score)
            .slice(0, 3)
            .map(({ item }) => item)

          if (relevant.length > 0) {
            return [
              "[RECENT NEWS CONTEXT]",
              ...relevant.map(
                (item) =>
                  `• ${item.title}\n  ${item.summary.slice(0, 300)}` +
                  (item.cves.length > 0 ? ` | CVEs: ${item.cves.join(", ")}` : "")
              ),
              "[END NEWS CONTEXT]",
            ].join("\n\n")
          }

          // Cache miss → Tavily live search
          const research = await researchWithTavily(prompt)
          if (research.cveContext || research.incidentContext) {
            return [
              "[LIVE THREAT INTELLIGENCE]",
              research.cveContext ? `Vulnerability info:\n${research.cveContext}` : "",
              research.incidentContext ? `Incident/Techniques:\n${research.incidentContext}` : "",
              "[END LIVE THREAT INTELLIGENCE]",
            ]
              .filter(Boolean)
              .join("\n\n")
          }
          return ""
        })()
      : Promise.resolve(""),
    userId
      ? prisma.userProfile.findUnique({
          where: { userId },
          select: { role: true, sector: true, defaultDifficulty: true, experienceYears: true },
        })
      : Promise.resolve(null),
  ])

  if (newsResult.status === "fulfilled" && newsResult.value) {
    intelContext = newsResult.value
  }

  if (userProfile.status === "fulfilled" && userProfile.value) {
    const p = userProfile.value
    const parts = [
      p.role ? `Role: ${p.role}` : null,
      p.sector ? `Sector: ${p.sector}` : null,
      p.defaultDifficulty ? `Preferred difficulty: ${p.defaultDifficulty}` : null,
      p.experienceYears ? `Experience: ${p.experienceYears} years` : null,
    ].filter(Boolean)

    if (parts.length > 0) {
      userProfileContext = `[TRAINEE PROFILE]\n${parts.join("\n")}\n[END TRAINEE PROFILE]`
    }
  }

  // ── Build final system prompt ─────────────────────────────────────────────
  const contextBlocks = [userProfileContext, intelContext].filter(Boolean).join("\n\n")
  const activeSystemPrompt = contextBlocks
    ? `${SYSTEM_PROMPT}\n\n${contextBlocks}`
    : SYSTEM_PROMPT

  // ── Layer 4: Haiku suggestion call ────────────────────────────────────────
  const rawKey = process.env.ANTHROPIC_API_KEY_2 ?? process.env.ANTHROPIC_API_KEY
  if (!rawKey) {
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "AI service not configured"),
      { status: 500 }
    )
  }

  const anthropic = new Anthropic({ apiKey: rawKey.trim().replace(/^['"]|['"]$/g, "") })

  try {
    const response = await anthropic.messages.create({
      model: HAIKU_MODEL,
      max_tokens: MAX_TOKENS,
      system: activeSystemPrompt,
      messages: [{ role: "user", content: prompt }],
    })

    const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === "text")
    const text = textBlock?.text ?? ""

    // Parse JSON response
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) {
      console.error(`[POST ${ENDPOINT}] Non-JSON response from Haiku:`, text.slice(0, 200))
      return NextResponse.json(
        createSuccessResponse<SuggestResult>({
          message: "No pude generar una sugerencia. Intentá con más detalle sobre el tipo de amenaza.",
          refinedTopic: prompt,
        })
      )
    }

    const raw = JSON.parse(match[0]) as Record<string, unknown>

    const validRoles = ["ciso", "security-engineer", "soc-analyst", "student"] as const
    type ValidRole = (typeof validRoles)[number]

    const result: SuggestResult = {
      message:
        typeof raw.message === "string" && raw.message.length > 0
          ? raw.message
          : "Diseñamos un escenario basado en tu idea.",
      refinedTopic:
        typeof raw.refinedTopic === "string" && raw.refinedTopic.length > 0
          ? raw.refinedTopic
          : prompt,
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

    // Coherence check: refinedTopic should contain at least one security-relevant word
    const SECURITY_SIGNAL = /\b(attack|breach|vuln|CVE|ransomware|phishing|malware|incident|credential|cloud|lateral|escalation|supply.?chain|ataque|brecha|incidente|seguridad|credential)\b/i
    if (!SECURITY_SIGNAL.test(result.refinedTopic)) {
      result.refinedTopic = prompt // fallback to raw input
    }

    return NextResponse.json(createSuccessResponse<SuggestResult>(result))
  } catch (err) {
    console.error(`[POST ${ENDPOINT}]`, err)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to generate suggestion"),
      { status: 500 }
    )
  }
}
