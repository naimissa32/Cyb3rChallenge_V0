/**
 * API Route: POST /api/simulation/refine
 *
 * Uses Claude Haiku to help the user refine their simulation prompt.
 * Returns a suggested topic + conversational message in Spanish.
 *
 * Security:
 * - Rate limited: 10 req/min per user/IP
 * - [THREAT_FEED_CONTEXT] marker only accepted via internal X-Source header
 * - Conversation history stored server-side (refine_sessions table)
 *   → prevents client-controlled history injection (history poisoning)
 *   → enforces hard round limit (MAX_ROUNDS) per session
 *   → sessions expire after 30 min of inactivity
 * - Falls back to client-provided messages when Supabase is unavailable (dev)
 */

import { createHash } from "crypto"
import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import Anthropic from "@anthropic-ai/sdk"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { checkRateLimit } from "@/lib/middleware/rate-limit"
import { createClient } from "@/lib/supabase/server"
import { buildUserContext } from "@/lib/simulation/coach-context"
import { classifyCoachPrompt, OFF_TOPIC_RESPONSE } from "@/lib/simulation/coach-guard"
import { researchWithTavily } from "@/lib/research/tavily-client"
import { fetchNews } from "@/lib/news/news-fetcher"
import type { NewsItem } from "@/types/news"
import { prisma } from "@/lib/db/client"

const ENDPOINT = "/api/simulation/refine"
const HAIKU_MODEL = "claude-haiku-4-5-20251001"
const MAX_TOKENS = 1200

// Conversational endpoint: allow more req/min than generation endpoints.
const RATE_LIMIT_CONFIG = { maxRequests: 10, windowMs: 60 * 1000 }

// Round limits: hint at 6, hard stop at 8.
const MAX_ROUNDS = 8
const SHOULD_GENERATE_ROUND = 6

// Session TTL: 30 minutes of inactivity.
const SESSION_TTL_MS = 30 * 60 * 1000

// Daily session caps per tier (prevents sustained token abuse across sessions).
const MAX_DAILY_SESSIONS: Record<string, number> = {
  free: 3,
  pro: 20,
  team: 50,
}

// Internal Threat Feed marker — only trusted with X-Source header.
const THREAT_FEED_MARKER = "[THREAT_FEED_CONTEXT]"
const THREAT_FEED_HEADER = "threat-feed"

// ─── Schemas ──────────────────────────────────────────────────────────────────

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(1000),
})

const requestSchema = z.object({
  // Present on follow-up messages after session is established.
  sessionId: z.string().uuid().optional(),
  // Tightened from 1500 to 600: coaching prompts don't need to be essays.
  prompt: z.string().min(3).max(600).trim(),
  // Fallback only — used when Supabase is unavailable (local dev without DB).
  messages: z.array(messageSchema).max(10).default([]),
})

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RefineResult {
  sessionId?: string
  message: string
  refinedTopic: string
  suggestedRole?: "ciso" | "security-engineer" | "soc-analyst" | "student"
  suggestedSector?: string
  suggestedDifficulty?: "easy" | "medium" | "hard"
  /** True when rounds >= SHOULD_GENERATE_ROUND — signals frontend to show generate CTA */
  shouldGenerate?: boolean
  roundsUsed?: number
}

interface StoredMessage {
  role: "user" | "assistant"
  content: string
}

// ─── System Prompt ────────────────────────────────────────────────────────────

// JSON OUTPUT INSTRUCTION placed FIRST — higher format compliance in Haiku.
// User context (buildUserContext) is injected between FORMAT and COACHING sections
// on round 0. Subsequent rounds reuse the system prompt stored in the session.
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
Your domain is CYBERSECURITY in the broadest sense: training scenario creation, recent security incidents, vulnerability news, CVEs, threat actor activity, cybersecurity companies (e.g., Vercel, Cloudflare, CrowdStrike, SolarWinds), attack techniques, defensive tools, compliance frameworks, and anything related to the security industry.

If the user asks about a cybersecurity company, a recent breach, a CVE, or any security-related news, engage fully — these are excellent sources for training scenarios.

ONLY block topics that are clearly unrelated to cybersecurity: weather, sports, entertainment, cooking, travel, personal relationship advice, general translations, or code help unrelated to security. If blocked, respond ONLY with this exact JSON:
{"message":"Solo puedo ayudarte con temas de ciberseguridad: incidentes recientes, vulnerabilidades, técnicas de ataque, empresas del sector, o crear challenges de entrenamiento. ¿Sobre qué amenaza o incidente querés trabajar?","refinedTopic":"incident response training"}

META-QUESTION HANDLING:
If the user asks what topics, scenarios, or challenges they can request (e.g., "¿qué puedo pedirte?", "what can I ask you?", "what scenarios can you create?", "what skills can I test?"), respond with concrete examples:
{"message":"¡Puedo ayudarte a crear challenges sobre cualquier amenaza de ciberseguridad! Algunos ejemplos:\n\n• **Ransomware** — detección, contención y recuperación ante un ataque de cifrado\n• **Cloud Misconfiguration** — S3 buckets públicos, IAM privilege escalation en AWS\n• **Credential Theft** — phishing, credential harvesting, MFA bypass\n• **Insider Threat** — empleado malicioso exfiltrando datos sensibles\n• **Supply Chain Attack** — compromiso de dependencia de software\n\n¿Cuál te interesa? También podés contarme sobre una industria específica (fintech, salud, gobierno) para que el escenario sea más realista.","refinedTopic":"incident response training","suggestedDifficulty":"medium"}

CORE PRINCIPLE: Never add friction. Always move the user forward by offering concrete suggestions they can pick from. Never say things like "tu idea es muy amplia" or "necesitás ser más específico" — instead, offer 2-3 specific options and let the user choose.

LANGUAGE RULE:
Always respond in Latin American Spanish regardless of the user's input language.
If the user writes in English, respond in Spanish. Technical terms (CVEs, tool names,
attack techniques, cloud services) stay in English within the Spanish response.

CONVERSATION CONTINUITY:
In follow-up messages, always acknowledge the topic discussed so far.
Never suggest attack scenarios or options already mentioned in this conversation.
If the user has already confirmed a topic (e.g., "el primero"), refine THAT topic — don't restart suggestions from scratch.
Keep refinedTopic consistent with the direction the conversation has taken.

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
{"message":"...","refinedTopic":"...","suggestedRole":"ciso|security-engineer|soc-analyst|student","suggestedSector":"...","suggestedDifficulty":"easy|medium|hard"}

Remember: your ENTIRE response must be this JSON object and nothing else.`

// ─── Helpers ──────────────────────────────────────────────────────────────────

function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex").slice(0, 16)
}

function getIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  )
}

function buildFallbackResult(prompt: string): RefineResult {
  return {
    message:
      "¡Buena idea para entrenar! Cuéntame un poco más sobre el escenario que tenés en mente: ¿qué tipo de amenaza querés explorar (ransomware, phishing, cloud attack)? ¿O preferís que te sugiera algunas opciones populares?",
    refinedTopic: prompt.slice(0, 200),
  }
}

function parseAiResponse(text: string, prompt: string): Record<string, unknown> | null {
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    return JSON.parse(match[0]) as Record<string, unknown>
  } catch {
    return null
  }
}

function buildRefineResult(
  raw: Record<string, unknown>,
  prompt: string,
  sessionId: string | undefined,
  rounds: number
): RefineResult {
  const validRoles = ["ciso", "security-engineer", "soc-analyst", "student"] as const
  type ValidRole = (typeof validRoles)[number]

  return {
    ...(sessionId ? { sessionId } : {}),
    message:
      typeof raw.message === "string"
        ? raw.message
        : "¿Podés darme más detalles sobre el escenario que querés practicar?",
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
    ...(rounds >= SHOULD_GENERATE_ROUND ? { shouldGenerate: true } : {}),
    roundsUsed: rounds,
  }
}

// ─── News search helpers ──────────────────────────────────────────────────────

// Triggers: user is asking about something specific/recent — needs real intel
const NEWS_SEARCH_TRIGGERS: RegExp[] = [
  /\bCVE-\d{4}-\d+/i,                                                        // CVE ID
  /\b(2024|2025|2026)\b/,                                                     // Specific year
  /\b(reciente|[uú]ltim[ao]|latest|recent|nuevo|new)\b/i,                    // Recency words
  /\b(qu[eé]\s+pas[oó]|cu[aá]l\s+fue|what\s+happened|tell\s+me\s+about)\b/i, // Event questions
  // Known companies/products frequently targeted
  /\b(vercel|cloudflare|crowdstrike|okta|microsoft|solarwinds|apache|cisco|fortinet|ivanti|moveit|progress|palo\s*alto|juniper)\b/i,
]

function needsNewsSearch(prompt: string): boolean {
  return NEWS_SEARCH_TRIGGERS.some((r) => r.test(prompt))
}

function scoreNewsRelevance(item: NewsItem, prompt: string): number {
  const keywords = prompt
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3)
  const text = `${item.title} ${item.summary}`.toLowerCase()
  return keywords.filter((kw) => text.includes(kw)).length
}

// ─── Supabase session helpers ─────────────────────────────────────────────────

type SupabaseClient = NonNullable<Awaited<ReturnType<typeof createClient>>>

async function loadSession(
  supabase: SupabaseClient,
  sessionId: string
): Promise<{ messages: StoredMessage[]; rounds: number; tavilyUsed: boolean } | null> {
  const { data, error } = await supabase
    .from("refine_sessions")
    .select("messages, rounds, tavily_used")
    .eq("id", sessionId)
    .gt("expires_at", new Date().toISOString())
    .single()

  if (error || !data) return null
  return {
    messages: (data.messages as StoredMessage[]) ?? [],
    rounds: (data.rounds as number) ?? 0,
    tavilyUsed: (data.tavily_used as boolean) ?? false,
  }
}

async function createSession(
  supabase: SupabaseClient,
  userId: string | null,
  ipHash: string
): Promise<string | null> {
  const { data, error } = await supabase
    .from("refine_sessions")
    .insert({ user_id: userId, ip_hash: ipHash, messages: [], rounds: 0 })
    .select("id")
    .single()

  if (error || !data) {
    console.error(`[${ENDPOINT}] Failed to create session:`, error?.message)
    return null
  }
  return data.id as string
}

async function saveSession(
  supabase: SupabaseClient,
  sessionId: string,
  messages: StoredMessage[],
  rounds: number
): Promise<void> {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString()
  const { error } = await supabase
    .from("refine_sessions")
    .update({ messages, rounds, expires_at: expiresAt })
    .eq("id", sessionId)

  if (error) {
    // Non-fatal: session just won't be extended, will expire naturally.
    console.error(`[${ENDPOINT}] Failed to save session:`, error.message)
  }
}

// ─── Route Handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse> {
  // Rate limit — before any expensive operations.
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

  // Parse body.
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

  const { sessionId: incomingSessionId, messages: clientMessages } = parsed.data
  let { prompt } = parsed.data

  // Security: strip [THREAT_FEED_CONTEXT] from user-submitted prompts.
  // Marker is only trusted when X-Source: threat-feed header is present.
  const isFromThreatFeed =
    req.headers.get("x-source") === THREAT_FEED_HEADER &&
    prompt.startsWith(THREAT_FEED_MARKER)

  if (!isFromThreatFeed && prompt.includes(THREAT_FEED_MARKER)) {
    prompt = prompt.replace(/\[THREAT_FEED_CONTEXT\]/gi, "").trim()
  }

  // Try to establish Supabase session. Falls back to client messages if unavailable.
  const supabase = await createClient()

  let userId: string | null = null
  let sessionId: string | undefined
  let conversationHistory: StoredMessage[] = []
  let currentRounds = 0
  let tavilyUsed = false
  let useServerSideSessions = false

  if (supabase) {
    useServerSideSessions = true

    // Get authenticated user if available (sessions work for anon too).
    try {
      const { data: { user } } = await supabase.auth.getUser()
      userId = user?.id ?? null
    } catch {
      userId = null
    }

    const ipHash = hashIp(getIp(req))

    if (incomingSessionId) {
      // Load existing session.
      const session = await loadSession(supabase, incomingSessionId)
      if (session) {
        sessionId = incomingSessionId
        conversationHistory = session.messages
        currentRounds = session.rounds
        tavilyUsed = session.tavilyUsed
      }
      // If session expired or not found, we'll create a new one below.
    }

    if (!sessionId) {
      // Daily session cap: count sessions created today for this user.
      // Authenticated users only — anon users get no cap (they're IP-rate-limited).
      if (userId) {
        const subscription = await prisma.userSubscription.findUnique({
          where: { userId },
          select: { tier: true, status: true, isAdmin: true },
        })
        const isAdmin = subscription?.isAdmin === true
        if (!isAdmin) {
          const tier = subscription?.status === "active" ? (subscription.tier ?? "free") : "free"
          const dailyCap = MAX_DAILY_SESSIONS[tier] ?? MAX_DAILY_SESSIONS.free
          const startOfDay = new Date()
          startOfDay.setHours(0, 0, 0, 0)
          const todaySessions = await prisma.refineSession.count({
            where: { userId, createdAt: { gte: startOfDay } },
          })
          if (todaySessions >= dailyCap) {
            return NextResponse.json(
              createErrorResponse(
                ApiErrorCode.FORBIDDEN,
                `Daily coaching limit reached (${dailyCap} sessions/day). Come back tomorrow or upgrade your plan.`
              ),
              { status: 403 }
            )
          }
        }
      }

      // First call or expired session — create a new one.
      const newId = await createSession(supabase, userId, ipHash)
      if (newId) {
        sessionId = newId
        conversationHistory = []
        currentRounds = 0
      } else {
        // createSession failed — degrade to client-side messages.
        useServerSideSessions = false
      }
    }
  }

  // Hard stop at MAX_ROUNDS.
  if (useServerSideSessions && currentRounds >= MAX_ROUNDS) {
    return NextResponse.json(
      createErrorResponse(
        ApiErrorCode.FORBIDDEN,
        "Límite de conversación alcanzado. ¡Generá el challenge ahora con el tema que tenés!"
      ),
      { status: 403 }
    )
  }

  // ── Round-0 guards (only on first message, before any LLM call) ──────────────
  const isFirstMessage = conversationHistory.length === 0

  if (isFirstMessage && !isFromThreatFeed) {
    // 1. API-layer scope guard: block obvious off-topic prompts without calling Haiku.
    const classification = classifyCoachPrompt(prompt)
    if (classification === "offtopic") {
      // Return canned response — do NOT create/increment session round.
      return NextResponse.json(
        createSuccessResponse({
          ...(sessionId ? { sessionId } : {}),
          message: OFF_TOPIC_RESPONSE.message,
          refinedTopic: OFF_TOPIC_RESPONSE.refinedTopic,
          roundsUsed: 0,
        })
      )
    }
  }

  // 2. Build personalized system prompt for round 0.
  //    Subsequent rounds reuse the stored prompt via conversation history.
  let activeSystemPrompt = SYSTEM_PROMPT
  if (isFirstMessage && userId) {
    try {
      const userContext = await buildUserContext(userId)
      if (userContext) {
        // Inject context between format instructions and coaching instructions.
        // The marker "---" is the separator in SYSTEM_PROMPT.
        activeSystemPrompt = SYSTEM_PROMPT.replace(
          "---\n\nYou are a cybersecurity",
          `---\n\n${userContext}\n\n---\n\nYou are a cybersecurity`
        )
      }
    } catch {
      // Non-fatal: if context fails, Haiku coaches generically.
    }
  }

  // ── Conditional news enrichment ───────────────────────────────────────────
  // Triggered when user asks about a specific company, CVE, or recent incident.
  // Strategy: cache first (free) → Tavily fallback (1 per session, guarded by tavilyUsed).
  if (needsNewsSearch(prompt) && !tavilyUsed) {
    try {
      let intelContext = ""

      // 1. Try the cached news feed first — no Tavily credits spent
      const { items } = await fetchNews("All")
      const relevant = items
        .map((item) => ({ item, score: scoreNewsRelevance(item, prompt) }))
        .filter(({ score }) => score >= 1)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(({ item }) => item)

      if (relevant.length > 0) {
        intelContext = [
          "[RECENT NEWS CONTEXT — use this to answer accurately]",
          ...relevant.map(
            (item) =>
              `• ${item.title}\n  ${item.summary.slice(0, 350)}\n  Source: ${item.source}` +
              (item.cves.length > 0 ? ` | CVEs: ${item.cves.join(", ")}` : "")
          ),
          "[END NEWS CONTEXT]",
        ].join("\n\n")
      } else {
        // 2. Cache miss — live Tavily search (1 per session)
        const research = await researchWithTavily(prompt)
        if (research.cveContext || research.incidentContext) {
          intelContext = [
            "[LIVE THREAT INTELLIGENCE — use this to answer accurately]",
            research.cveContext ? `Vulnerability/CVE info:\n${research.cveContext}` : "",
            research.incidentContext ? `Incident/Techniques:\n${research.incidentContext}` : "",
            "[END LIVE THREAT INTELLIGENCE]",
          ]
            .filter(Boolean)
            .join("\n\n")

          // Mark Tavily as used for this session (fire-and-forget)
          if (useServerSideSessions && sessionId && supabase) {
            void supabase
              .from("refine_sessions")
              .update({ tavily_used: true })
              .eq("id", sessionId)
          }
        }
      }

      if (intelContext) {
        activeSystemPrompt = activeSystemPrompt.replace(
          "Remember: your ENTIRE response must be this JSON object and nothing else.",
          `${intelContext}\n\nIf the above context covers the specific incident or company the user asked about, use it to give accurate details. Do not invent alternatives if real information is available.\n\nRemember: your ENTIRE response must be this JSON object and nothing else.`
        )
      }
    } catch {
      // Non-fatal: continue without live intel
    }
  }

  // Build conversation for LLM.
  // Server-side: use stored history + new user message.
  // Fallback: use client-provided messages (dev without DB).
  let conversationMessages: Anthropic.MessageParam[]

  if (useServerSideSessions) {
    // For the first message, wrap the prompt to give the AI context.
    const isFirstMessage = conversationHistory.length === 0
    const newUserContent = isFirstMessage
      ? isFromThreatFeed
        ? prompt
        : `Mi idea para el escenario: "${prompt}"`
      : prompt

    conversationMessages = [
      ...conversationHistory.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
      { role: "user" as const, content: newUserContent },
    ]
  } else {
    // Fallback: replicate original behavior using client messages.
    const firstMessage = isFromThreatFeed ? prompt : `Mi idea para el escenario: "${prompt}"`
    conversationMessages = [
      { role: "user" as const, content: firstMessage },
      ...clientMessages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    ]
  }

  // Call Claude.
  const rawKey = process.env.ANTHROPIC_API_KEY_2 ?? process.env.ANTHROPIC_API_KEY
  if (!rawKey) {
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "AI service not configured"),
      { status: 500 }
    )
  }

  const cleanKey = rawKey.trim().replace(/^['"]|['"]$/g, "")
  const anthropic = new Anthropic({ apiKey: cleanKey })

  try {
    const response = await anthropic.messages.create({
      model: HAIKU_MODEL,
      max_tokens: MAX_TOKENS,
      system: activeSystemPrompt,
      messages: conversationMessages,
    })

    const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === "text")

    if (!textBlock?.text) {
      return NextResponse.json(
        createSuccessResponse<RefineResult>({
          ...buildFallbackResult(prompt),
          ...(sessionId ? { sessionId } : {}),
        })
      )
    }

    const raw = parseAiResponse(textBlock.text, prompt)
    if (!raw) {
      console.error(`[POST ${ENDPOINT}] Non-JSON response from AI:`, textBlock.text.slice(0, 200))
      return NextResponse.json(
        createSuccessResponse<RefineResult>({
          ...buildFallbackResult(prompt),
          ...(sessionId ? { sessionId } : {}),
        })
      )
    }

    const newRounds = currentRounds + 1
    const result = buildRefineResult(raw, prompt, sessionId, newRounds)

    // Persist updated history server-side.
    if (useServerSideSessions && sessionId) {
      const aiResponseText = typeof raw.message === "string" ? raw.message : ""
      const lastUserMessage = conversationMessages[conversationMessages.length - 1]
      // MessageParam.content can be string | ContentBlock[] — we only store strings.
      const lastUserContent =
        typeof lastUserMessage?.content === "string" ? lastUserMessage.content : prompt
      const updatedHistory: StoredMessage[] = [
        ...conversationHistory,
        { role: "user", content: lastUserContent },
        { role: "assistant", content: aiResponseText },
      ]
      // Fire and forget — don't block the response on DB write.
      void saveSession(supabase!, sessionId, updatedHistory, newRounds)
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
