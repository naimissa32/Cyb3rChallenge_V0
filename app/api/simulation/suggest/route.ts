/**
 * API Route: POST /api/simulation/suggest
 *
 * V2 pipeline: conversational guide → enriched prompt → Haiku scenario suggestion
 *
 * Pipeline:
 *   Step 1: Jailbreak check (regex, free) — blocks prompt injection only
 *   Step 2: GPT-4.1-nano guide (every prompt, ~$0.00006) — classifies + enriches:
 *             CLARIFY  → returns a guiding question, no Haiku call
 *             GENERATE → passes enriched_prompt to Haiku
 *             REDIRECT → proposes a topic from user profile, no Haiku call
 *   Step 3: Haiku suggestion (only on GENERATE, ~$0.004)
 *
 * No sessions. No conversation history. One call per user interaction.
 */

import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import Anthropic from "@anthropic-ai/sdk"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { checkRateLimit } from "@/lib/middleware/rate-limit"
import { createClient } from "@/lib/supabase/server"
import { checkJailbreak, JAILBREAK_RESPONSE } from "@/lib/simulation/coach-guard"
import { classifyAndGuide } from "@/lib/simulation/intent-classifier"
import type { UserProfileContext } from "@/lib/simulation/intent-classifier"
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
  // 800 chars to accommodate [THREAT_FEED_CONTEXT] prompts (title + CVEs + truncated summary).
  prompt: z.string().min(3).max(800).trim(),
})

// ─── Response type ────────────────────────────────────────────────────────────

export interface SuggestResult {
  message: string
  refinedTopic: string
  suggestedRole?: "ciso" | "security-engineer" | "soc-analyst" | "student"
  suggestedSector?: string
  suggestedDifficulty?: "easy" | "medium" | "hard"
  /** True when the prompt was blocked or redirected — no TEMA SUGERIDO should be shown */
  blocked?: boolean
  /** True when the AI is asking a clarifying question — no TEMA SUGERIDO, show input */
  clarifying?: boolean
}

// ─── Haiku system prompt ──────────────────────────────────────────────────────

const HAIKU_SYSTEM_PROMPT = `CRITICAL: Output ONLY valid JSON. Start with { end with }. No markdown. No text before or after.

You are a cybersecurity challenge designer. Given a specific scenario description and trainee profile, design ONE incident response training scenario.

OUTPUT FORMAT:
{"message":"...","refinedTopic":"...","suggestedRole":"ciso|security-engineer|soc-analyst|student","suggestedSector":"...","suggestedDifficulty":"easy|medium|hard"}

SCOPE ENFORCEMENT:
Your domain is cybersecurity exclusively: incident response, attack techniques, CVEs, malware, cloud security, identity and access, web vulnerabilities, threat detection, forensics, compliance breaches, and red/blue team exercises.
If the input is clearly NOT cybersecurity (weather, sports, cooking, travel, entertainment, general programming without a security angle, relationship advice), respond with this exact JSON and nothing else:
{"message":"Solo puedo ayudarte a diseñar challenges de ciberseguridad. Describí un tipo de ataque, técnica, incidente, o herramienta de seguridad que querés practicar.","refinedTopic":"incident response training","suggestedRole":"soc-analyst","suggestedDifficulty":"medium"}

RULES for message (cybersecurity inputs only):
- 2-3 sentences in Latin American Spanish
- Briefly confirm what they'll practice (attack techniques + response skills)
- Be direct. No "¡Excelente elección!" or filler openings.
- Technical terms (CVEs, tools, protocols, services) stay in English within Spanish text.
- Use the trainee profile to personalize tone and focus.

RULES for refinedTopic:
- 15-25 words, specific and technical
- BAD: "cloud security incident"
- GOOD: "AWS Lambda environment variable injection — secrets exfiltration detection and containment"
- Use the scenario description provided — it is already enriched, make it precise.

RULES for suggestedRole:
- Scenario character the trainee will play (NOT their job title):
- ciso → risk decisions and executive comms; security-engineer → technical response
- soc-analyst → detection and triage; student → guided and explanatory
- Infer from the scenario type.

RULES for suggestedSector and suggestedDifficulty:
- If [TRAINEE PROFILE] provides "Preferred difficulty" → OMIT suggestedDifficulty.
- If [TRAINEE PROFILE] provides "Sector" → OMIT suggestedSector.
- Only infer when the profile does NOT provide them.`

// ─── News search helpers ──────────────────────────────────────────────────────

// Broad triggers — used for the FREE cache search (fetchNews).
const NEWS_CACHE_TRIGGERS: RegExp[] = [
  /\bCVE-\d{4}-\d+/i,
  /\b(2024|2025|2026)\b/,
  /\b(reciente|[uú]ltim[ao]|latest|recent|nueva?|new|actual|ahora|hoy)\b/i,
  /\b(qu[eé]\s+pas[oó]|cu[aá]l\s+fue|what\s+happened|tell\s+me\s+about)\b/i,
  /\b(vercel|cloudflare|crowdstrike|okta|microsoft|solarwinds|apache|cisco|fortinet|ivanti|moveit|palo\s*alto|juniper|aws|google|meta|github|gitlab|atlassian|citrix|vmware|f5|pulse|vpn|alibaba|aliyun|oracle|ibm|digitalocean|huawei|sap|salesforce|servicenow|snowflake|datadog|splunk)\b/i,
]

// Strict triggers — used for the PAID Tavily live search fallback (~$0.008/call).
const TAVILY_STRICT_TRIGGERS: RegExp[] = [
  /\bCVE-\d{4}-\d+/i,
  /\b(reciente|[uú]ltim[ao]|latest|recent|nueva?|new|current|ahora|actualmente|esta\s+semana|este\s+mes)\b/i,
  /\b(vercel|cloudflare|crowdstrike|okta|microsoft|solarwinds|apache|cisco|fortinet|ivanti|moveit|palo\s*alto|juniper|github|gitlab|atlassian|citrix|vmware|f5|pulse|alibaba|oracle|huawei)\b.{0,80}\b(incident|breach|vuln|hack|attack|compromis|brecha|ataque|vulnerabilidad|expos)/i,
]

function needsCacheSearch(prompt: string): boolean {
  return NEWS_CACHE_TRIGGERS.some((r) => r.test(prompt))
}

function needsTavilySearch(prompt: string): boolean {
  return TAVILY_STRICT_TRIGGERS.some((r) => r.test(prompt))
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

  // ── Step 1: Jailbreak check ───────────────────────────────────────────────
  // Only blocks mechanical prompt-injection attempts. Does NOT classify topics.
  if (checkJailbreak(prompt) === "blocked") {
    return NextResponse.json(
      createSuccessResponse<SuggestResult>({
        message: JAILBREAK_RESPONSE.message,
        refinedTopic: "",
        blocked: true,
      })
    )
  }

  // ── Auth (optional — enriches guide + profile with user data) ────────────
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

  // ── Fetch user profile (needed by both guide and Haiku) ──────────────────
  let profileData: UserProfileContext | null = null
  if (userId) {
    try {
      profileData = await prisma.userProfile.findUnique({
        where: { userId },
        select: { role: true, sector: true, defaultDifficulty: true, experienceYears: true },
      })
    } catch {
      // Non-fatal: continue without profile
    }
  }

  // ── Step 2: GPT-4.1-nano conversational guide ────────────────────────────
  // Runs on EVERY prompt. Classifies cybersec relevance, guides vague requests,
  // enriches specific ones, and proposes profile-based topics when off-domain.
  //
  // Threat Feed prompts bypass the guide — they are pre-vetted news context.
  const isThreatFeedContext = prompt.startsWith("[THREAT_FEED_CONTEXT]")

  let classifierAction: string = "GENERATE"
  let classifierMessage: string | null = null
  let enrichedPrompt: string = prompt

  if (!isThreatFeedContext) {
    const guided = await classifyAndGuide(prompt, profileData)

    if (guided === null) {
      // Classifier unavailable (no API key, timeout, or parse error).
      // Fail-open: pass the original prompt to Haiku rather than blocking the user.
      // Haiku's system prompt handles scope enforcement as a second layer.
      classifierAction = "GENERATE"
      console.warn(`[POST ${ENDPOINT}] Classifier unavailable — proceeding with raw prompt`)
    }

    if (guided !== null) {
      classifierAction = guided.action
      classifierMessage = guided.message

      if (guided.action === "CLARIFY") {
        // Return the guiding question — no Haiku call needed
        console.log(JSON.stringify({ ts: new Date().toISOString(), endpoint: ENDPOINT, action: "CLARIFY", has_profile: profileData !== null }))
        return NextResponse.json(
          createSuccessResponse<SuggestResult>({
            message: guided.message,
            refinedTopic: "",
            clarifying: true,
          })
        )
      }

      if (guided.action === "REDIRECT") {
        // Off-topic — propose a profile-based topic, no Haiku call
        console.log(JSON.stringify({ ts: new Date().toISOString(), endpoint: ENDPOINT, action: "REDIRECT", has_profile: profileData !== null }))
        return NextResponse.json(
          createSuccessResponse<SuggestResult>({
            message: guided.message,
            refinedTopic: "",
            blocked: true,
          })
        )
      }

      // GENERATE: use the enriched prompt for Haiku instead of raw user input
      if (guided.enriched_prompt) {
        enrichedPrompt = guided.enriched_prompt
      }
    }
  }

  // ── Step 3: News enrichment (parallel) ───────────────────────────────────
  let intelContext = ""
  let tavilyFired = false

  // Search against both the original prompt and the enriched description
  const searchTarget = `${prompt} ${enrichedPrompt}`

  if (needsCacheSearch(searchTarget)) {
    try {
      const { items } = await fetchNews("All")
      const relevant = items
        .map((item) => ({ item, score: scoreRelevance(item, searchTarget) }))
        .filter(({ score }) => score >= 1)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(({ item }) => item)

      if (relevant.length > 0) {
        intelContext = [
          "[RECENT NEWS CONTEXT]",
          ...relevant.map(
            (item) =>
              `• ${item.title}\n  ${item.summary.slice(0, 300)}` +
              (item.cves.length > 0 ? ` | CVEs: ${item.cves.join(", ")}` : "")
          ),
          "[END NEWS CONTEXT]",
        ].join("\n\n")
      } else if (needsTavilySearch(searchTarget)) {
        tavilyFired = true
        const research = await researchWithTavily(prompt)
        if (research.cveContext || research.incidentContext) {
          intelContext = [
            "[LIVE THREAT INTELLIGENCE]",
            research.cveContext ? `Vulnerability info:\n${research.cveContext}` : "",
            research.incidentContext ? `Incident/Techniques:\n${research.incidentContext}` : "",
            "[END LIVE THREAT INTELLIGENCE]",
          ]
            .filter(Boolean)
            .join("\n\n")
        }
      }
    } catch {
      // Non-fatal: continue without news context
    }
  }

  // ── Build Haiku system prompt ─────────────────────────────────────────────
  const profileBlock = profileData
    ? [
        profileData.role ? `Role: ${profileData.role}` : null,
        profileData.sector ? `Sector: ${profileData.sector}` : null,
        profileData.defaultDifficulty ? `Preferred difficulty: ${profileData.defaultDifficulty}` : null,
        profileData.experienceYears ? `Experience: ${profileData.experienceYears}` : null,
      ]
        .filter(Boolean)
        .join("\n")
    : null

  const contextBlocks = [
    profileBlock ? `[TRAINEE PROFILE]\n${profileBlock}\n[END TRAINEE PROFILE]` : null,
    intelContext || null,
  ]
    .filter(Boolean)
    .join("\n\n")

  const activeSystemPrompt = contextBlocks
    ? `${HAIKU_SYSTEM_PROMPT}\n\n${contextBlocks}`
    : HAIKU_SYSTEM_PROMPT

  // ── Step 4: Haiku suggestion call ────────────────────────────────────────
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
      // Pass the enriched prompt to Haiku, not the raw user input
      messages: [{ role: "user", content: enrichedPrompt }],
    })

    const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === "text")
    const text = textBlock?.text ?? ""

    const match = text.match(/\{[\s\S]*\}/)
    if (!match) {
      console.error(`[POST ${ENDPOINT}] Non-JSON response from Haiku:`, text.slice(0, 200))
      return NextResponse.json(
        createSuccessResponse<SuggestResult>({
          message: "No pude generar una sugerencia. Intentá con más detalle sobre el tipo de amenaza.",
          refinedTopic: enrichedPrompt,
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
          : classifierMessage ?? "Diseñamos un escenario basado en tu idea.",
      refinedTopic:
        typeof raw.refinedTopic === "string" && raw.refinedTopic.length > 0
          ? raw.refinedTopic
          : enrichedPrompt,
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

    // Profile overrides: onboarding values always win over Haiku's inference
    if (profileData) {
      const d = profileData.defaultDifficulty
      if (d === "easy" || d === "medium" || d === "hard") {
        result.suggestedDifficulty = d
      }
      if (profileData.sector) {
        result.suggestedSector = profileData.sector
      }
    }

    // Coherence check: refinedTopic must contain a security signal
    const SECURITY_SIGNALS: RegExp[] = [
      /\b(attack|breach|vuln|CVE|ransomware|phishing|malware|incident|credential|lateral|escalat|supply.?chain|exfiltrat|persist|exploit|compromise|intrusion|threat|zero.?day|apt|backdoor|rootkit|trojan|worm|botnet|c2|ddos|mitm)\b/i,
      /\b(misconfigur|container.escape|pod.breakout|s3.expos|iam.escalat|cloud.attack|kubernetes.attack)\b/i,
      /\b(mfa.bypass|session.hijack|token.theft|oauth|jwt.forg|kerberoast|pass.the.hash|dcsync|lsass)\b/i,
      /\b(sqli|sql.inject|xss|cross.site|csrf|ssrf|xxe|rce|lfi|rfi|path.traversal|buffer.overflow|deserialization)\b/i,
      /\b(siem|soc|edr|xdr|soar|csirt|pentest|red.team|blue.team|threat.hunt)\b/i,
      /\b(iam|rbac|abac|pam|zero.trust|privileged.access|service.account)\b/i,
      /\b(ataque|brecha|incidente|seguridad|vulnerabilidad|amenaza|hackeo|malicioso|forense|contenci[oó]n|escalaci[oó]n|credenciales|exfiltraci[oó]n|permisos|privilegios)\b/i,
    ]
    const coherencePassed = SECURITY_SIGNALS.some((r) => r.test(result.refinedTopic))
    if (!coherencePassed) {
      result.refinedTopic = enrichedPrompt
    }

    // Structured pipeline log
    console.log(
      JSON.stringify({
        ts: new Date().toISOString(),
        endpoint: ENDPOINT,
        classifier_action: classifierAction,
        threat_feed: isThreatFeedContext,
        cache_hit: !tavilyFired,
        tavily_fired: tavilyFired,
        blocked: false,
        has_profile: profileData !== null,
        coherence_passed: coherencePassed,
        cost_usd_estimate:
          (!isThreatFeedContext ? 0.00006 : 0) +
          (tavilyFired ? 0.008 : 0) +
          0.004,
      })
    )

    return NextResponse.json(createSuccessResponse<SuggestResult>(result))
  } catch (err) {
    console.error(`[POST ${ENDPOINT}]`, err)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to generate suggestion"),
      { status: 500 }
    )
  }
}
