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
- Use the trainee profile to personalize the tone and focus of the message.

RULES for refinedTopic:
- 15-25 words, specific and technical
- Transform vague input into a precise scenario
- BAD: "cloud security incident"
- GOOD: "AWS Lambda environment variable injection — secrets exfiltration detection and containment"
- If live threat intelligence is provided below, use it to make the topic accurate

RULES for suggestedRole:
- This is the SCENARIO CHARACTER the trainee will play, not their job title.
- ciso → risk decisions and executive comms under pressure
- security-engineer → technical containment and remediation
- soc-analyst → detection, triage, and investigation
- student → guided, explanatory, lower pressure
- Infer from the topic type and trainee profile.

RULES for suggestedSector and suggestedDifficulty:
- If [TRAINEE PROFILE] below includes "Preferred difficulty" → OMIT suggestedDifficulty (set server-side from profile).
- If [TRAINEE PROFILE] below includes "Sector" → OMIT suggestedSector (set server-side from profile).
- Only infer these fields when the profile does NOT provide them (unauthenticated users).`

// ─── News search helpers ──────────────────────────────────────────────────────

// Broad triggers — used for the FREE cache search (fetchNews).
// Includes year mentions because cache lookup is zero-cost.
const NEWS_CACHE_TRIGGERS: RegExp[] = [
  /\bCVE-\d{4}-\d+/i,
  /\b(2024|2025|2026)\b/,
  /\b(reciente|[uú]ltim[ao]|latest|recent|nueva?|new|actual|ahora|hoy)\b/i,
  /\b(qu[eé]\s+pas[oó]|cu[aá]l\s+fue|what\s+happened|tell\s+me\s+about)\b/i,
  /\b(vercel|cloudflare|crowdstrike|okta|microsoft|solarwinds|apache|cisco|fortinet|ivanti|moveit|palo\s*alto|juniper|aws|google|meta|github|gitlab|atlassian|citrix|vmware|f5|pulse|vpn|alibaba|aliyun|oracle|ibm|digitalocean|huawei|sap|salesforce|servicenow|snowflake|datadog|splunk)\b/i,
]

// Strict triggers — used for the PAID Tavily live search fallback (~$0.008/call).
// Only fires when the user explicitly needs fresh threat intelligence:
//   a) exact CVE reference
//   b) temporal freshness keywords ("reciente", "latest", etc.)
//   c) named company/vendor + incident context
// Year alone (e.g. "quiero practicar un ataque de 2024") does NOT trigger Tavily.
const TAVILY_STRICT_TRIGGERS: RegExp[] = [
  /\bCVE-\d{4}-\d+/i,
  /\b(reciente|[uú]ltim[ao]|latest|recent|nueva?|new|current|ahora|actualmente|esta\s+semana|este\s+mes)\b/i,
  /\b(vercel|cloudflare|crowdstrike|okta|microsoft|solarwinds|apache|cisco|fortinet|ivanti|moveit|palo\s*alto|juniper|github|gitlab|atlassian|citrix|vmware|f5|pulse)\b.{0,80}\b(incident|breach|vuln|hack|attack|compromis|brecha|ataque|vulnerabilidad|expos)/i,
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

  // ── Layer 1: regex pre-filter ─────────────────────────────────────────────
  // Prompts prefixed with [THREAT_FEED_CONTEXT] originate from the curated Threat Feed
  // (pre-vetted cybersecurity news). Skip classification layers entirely — they are
  // guaranteed to be on-domain and would otherwise fail as "ambiguous" when the article
  // has no explicit CVE mention in the title.
  const l1 = prompt.startsWith("[THREAT_FEED_CONTEXT]")
    ? ("cybersec" as const)
    : classifyCoachPrompt(prompt)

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
  let l2Action: string | null = null
  let l2Confidence: number | null = null

  if (l1 === "ambiguous") {
    const l2 = await classifyIntent(prompt)
    l2Action = l2?.recommended_action ?? null
    l2Confidence = l2?.confidence ?? null

    if (l2 === null) {
      // Classifier timed out or failed on an already-ambiguous prompt.
      // Fail-safe: don't let uncertain prompts through — ask for clarification.
      console.warn(`[POST ${ENDPOINT}] L2 classifier failed on ambiguous prompt — fail-safe ASK_CLARIFICATION`)
      return NextResponse.json(
        createSuccessResponse<SuggestResult>({
          message: CANNED_RESPONSES.ASK_CLARIFICATION.message,
          refinedTopic: "",
          blocked: true,
        })
      )
    }

    if (l2.recommended_action !== "ALLOW") {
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

  let tavilyFired = false

  const [newsResult, userProfile] = await Promise.allSettled([
    needsCacheSearch(prompt)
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

          // Cache miss → Tavily live search only if the prompt warrants real-time intel.
          // Year mentions alone (e.g. "ataque de 2024") do NOT justify a paid API call.
          if (!needsTavilySearch(prompt)) return ""

          tavilyFired = true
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

  // profileData is kept for post-generation overrides (difficulty, sector).
  const profileData = userProfile.status === "fulfilled" ? userProfile.value : null

  if (profileData) {
    const parts = [
      profileData.role ? `Role: ${profileData.role}` : null,
      profileData.sector ? `Sector: ${profileData.sector}` : null,
      profileData.defaultDifficulty ? `Preferred difficulty: ${profileData.defaultDifficulty}` : null,
      profileData.experienceYears ? `Experience: ${profileData.experienceYears}` : null,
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

    // ── Profile overrides ────────────────────────────────────────────────────
    // Authenticated users have difficulty and sector set from onboarding.
    // These always take precedence over Haiku's inference.
    // suggestedRole stays from Haiku — it's the scenario character (ciso/soc-analyst/etc.),
    // which is a different taxonomy from the onboarding role (defender/attacker/builder/etc.).
    if (profileData) {
      if (profileData.defaultDifficulty) {
        const d = profileData.defaultDifficulty
        if (d === "easy" || d === "medium" || d === "hard") {
          result.suggestedDifficulty = d
        }
      }
      if (profileData.sector) {
        result.suggestedSector = profileData.sector
      }
    }

    // Coherence check: refinedTopic should contain at least one security-relevant word.
    // Bilingüal — covers EN + ES terms and common acronyms/tools missed by a basic check.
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
      result.refinedTopic = prompt // fallback to raw input
    }

    // Structured pipeline log for cost/quality tracking
    console.log(
      JSON.stringify({
        ts: new Date().toISOString(),
        endpoint: ENDPOINT,
        l1,
        l2_action: l2Action,
        l2_confidence: l2Confidence,
        cache_hit: !tavilyFired,
        tavily_fired: tavilyFired,
        blocked: false,
        has_profile: profileData !== null,
        coherence_passed: coherencePassed,
        cost_usd_estimate:
          (l2Action !== null ? 0.000044 : 0) +
          (tavilyFired ? 0.008 : 0) +
          0.004, // Haiku base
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
