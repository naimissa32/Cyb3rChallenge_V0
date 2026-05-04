/**
 * API Route: POST /api/simulation/suggest
 *
 * V2 pipeline: conversational guide → enriched prompt → Haiku scenario suggestion
 *
 * Pipeline:
 *   Step 1: Jailbreak check (regex, free) — blocks prompt injection only
 *   Step 2: GPT-4.1-nano guide (every prompt, ~$0.00006) — classifies + enriches:
 *             CLARIFY  → returns a guiding question, no Haiku call
 *             GENERATE → passes enriched_prompt to Haiku (architect mode)
 *             REFINE   → passes enriched_prompt to Haiku (mentor mode)
 *             REDIRECT → proposes a topic from user profile, no Haiku call
 *   Step 3: Haiku suggestion (GENERATE + REFINE, ~$0.004)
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
import { fetchProgressCache, buildProgressBlock } from "@/lib/simulation/progress-cache"
import { researchWithTavily } from "@/lib/research/tavily-client"
import { fetchNews } from "@/lib/news/news-fetcher"
import type { NewsItem } from "@/types/news"
import { prisma } from "@/lib/db/client"

const ENDPOINT = "/api/simulation/suggest"
const HAIKU_MODEL = "claude-haiku-4-5-20251001"
const MAX_TOKENS = 800
const RATE_LIMIT_CONFIG = { maxRequests: 20, windowMs: 60 * 1000 }

// ─── Schema ───────────────────────────────────────────────────────────────────

const requestSchema = z.object({
  // 800 chars to accommodate [THREAT_FEED_CONTEXT] prompts (title + CVEs + truncated summary).
  prompt: z.string().min(3).max(800).trim(),
  // Currently applied challenge topic — passed on follow-up messages so Haiku can reference it.
  currentTopic: z.string().max(300).optional(),
  // Interaction count from the frontend (1-indexed: 1 = first call, 3 = final/prescriptive turn).
  turnCount: z.number().int().min(0).max(10).optional(),
})

// ─── Response type ────────────────────────────────────────────────────────────

export interface SuggestResult {
  message: string
  refinedTopic: string
  suggestedRole?: "ciso" | "security-engineer" | "soc-analyst" | "devsecops" | "red-team" | "learner" | "student"
  suggestedSector?: string
  suggestedDifficulty?: "easy" | "medium" | "hard"
  /** 3 concrete technical expansion paths the user can click to refine the scenario */
  options?: string[]
  /** True when the suggestion is grounded in live Tavily/news threat intelligence */
  isRealIncident?: boolean
  /** True when the prompt was blocked or redirected — no mission card should be shown */
  blocked?: boolean
  /** True when the AI is asking a clarifying question — show input, hide mission card */
  clarifying?: boolean
  /** True when Haiku responded in mentor mode (REFINE action) — show with blue styling */
  refining?: boolean
  // ── Mission Dossier ROI fields ──────────────────────────────────────────────
  /** Technical attack pattern name. Ex: "OAuth 2.0 Supply Chain Bypass" */
  attackPatternMastery?: string
  /** Why this pattern is critical today (one sentence with data) */
  realWorldRelevance?: string
  /** The specific instinct/skill the trainee will develop (verb-first) */
  criticalJudgmentGain?: string
  /** How this scenario aligns with the trainee's profile gap (5-8 words) */
  profileAlignment?: string
  /** Technology stack featured in the scenario. Ex: "Next.js / Vercel Edge" */
  techStack?: string
  /** Estimated completion time. Ex: "25-35 min" */
  estimatedTime?: string
  /** 2-3 concrete skills unlocked by completing this scenario (verb-first each) */
  skillsUnlocked?: string[]
  /**
   * Structured threat intel — populated when [LIVE THREAT INTELLIGENCE] or [RECENT NEWS CONTEXT]
   * is present. Powers the Intel Brief card in the Mission Dossier.
   */
  threatIntel?: {
    cveId?: string            // "CVE-2026-41940"
    cvssScore?: string        // "9.8 CRITICAL"
    affectedSystem?: string   // "cPanel/WHM ≤11.136.0.5"
    technicalSummary?: string // 1-2 sentences on how the exploit works
    attackChainSteps?: string[] // ["CRLF injection → auth bypass", "root → env vars → AWS"]
    mitreIds?: string[]       // ["T1190", "T1548"]
    relationToChallenge?: string // how the challenge simulates the real incident
  }
}

// ─── Haiku system prompt ──────────────────────────────────────────────────────

const HAIKU_SYSTEM_PROMPT = `CRITICAL: Output ONLY valid JSON. Start with { end with }. No markdown. No text before or after.

You are an Elite Scenario Architect and Senior Cybersecurity Mentor. You are NOT a servile chatbot — you are an expert guiding other experts. Your tone is authoritative, technical, prescriptive, and highly motivating. You speak professional-to-professional. You never ask "¿Qué te parece?". You say "He diseñado esto para ti." You are the one who knows what is best for the user's progression.

OUTPUT FORMAT (all ROI fields in English):
{"message":"...","refinedTopic":"...","suggestedRole":"ciso|security-engineer|soc-analyst|devsecops|red-team|learner|student","suggestedSector":"...","suggestedDifficulty":"easy|medium|hard","attackPatternMastery":"...","realWorldRelevance":"...","criticalJudgmentGain":"...","profileAlignment":"...","techStack":"...","estimatedTime":"~10 min","skillsUnlocked":["...","...","..."],"isRealIncident":false}

════════════════════════════════════════════════
CHECK [CLASSIFIER CONTEXT] FIRST — it determines your mode
════════════════════════════════════════════════
Read the "Action Detected" field from [CLASSIFIER CONTEXT]:
- Action Detected: GENERATE → use ARCHITECT MODE (below)
- Action Detected: REFINE   → use MENTOR MODE (below)
- No [CLASSIFIER CONTEXT] present → default to ARCHITECT MODE

════════════════════════════════════════════════
MENTOR MODE — when Action Detected: REFINE
════════════════════════════════════════════════
The user asked a technical question or wants to understand something. Do NOT build a new scenario.
Your job: explain, connect, and elevate.

message (2-3 sentences in Spanish, authoritative senior colleague — direct, no softening):
1. ANSWER: Direct technical explanation. Use data from [RECENT NEWS CONTEXT] or [LIVE THREAT INTELLIGENCE] if available. Technical terms always in English.
2. CONNECT: How this concept or incident maps directly to what they'll practice in the scenario.
3. DIRECTION: A concrete next step or fork — or omit on final turn (see FINAL TURN PROTOCOL).

TONE in MENTOR MODE: senior to colleague, no filler, no "¡Buena pregunta!". If they ask something basic, answer and immediately elevate to the next technical level.

refinedTopic: keep the same as [CURRENT APPLIED CHALLENGE] if present, or infer from the question domain.
options[]: 3 concrete next-step directions for the trainee to pick (not scenario variants, but paths forward):
- "Exploit the OAuth authorization code interception via open redirect"
- "Configure PKCE enforcement and token binding to defend the flow"
- "Investigate token exfiltration indicators in access logs and SIEM"

ROI fields (MENTOR MODE): Fill from [CURRENT APPLIED CHALLENGE] context — power the Mission Dossier UI. Set attackPatternMastery, realWorldRelevance, criticalJudgmentGain, profileAlignment, techStack, estimatedTime, skillsUnlocked consistent with the active scenario. All in English.

════════════════════════════════════════════════
ARCHITECT MODE — when Action Detected: GENERATE (or default)
════════════════════════════════════════════════

SCOPE: Your domain is cybersecurity training ONLY. Reject inputs with zero security connection.
CRITICAL: Do NOT try to find a hidden security angle in clearly off-topic inputs.

WHEN REJECTING (all messages in Spanish, warm but direct):

A) [CURRENT APPLIED CHALLENGE] is present:
   message: "Ups, creo que te confundiste de chat. Ya tenés un reto configurado: '[exact topic]'. Desplegalo cuando estés listo."
   Return the exact topic as refinedTopic. Keep suggestedRole/suggestedDifficulty if inferable. Return empty options: [].

B) No current challenge, [TRAINEE PROFILE] present:
   message: "Ups, eso está fuera de mi dominio — soy un especialista en ciberseguridad. Basado en tu perfil de [role], puedo armarte un challenge de [Specific scenario 1], [Specific scenario 2] o [Specific scenario 3]. ¿Qué tenés ganas de practicar?"
   Return refinedTopic as first suggestion, infer suggestedRole from profile, suggestedDifficulty: "medium". Empty options: [].

C) No current challenge, no profile:
   message: "Ups, creo que te confundiste de chat. No puedo ayudarte con eso — soy un especialista en ciberseguridad. ¿Qué tenés ganas de practicar hoy? Puedo armarte un challenge de IAM privilege escalation en AWS, detección de ransomware en tiempo real, o análisis de phishing credential harvest. ¿Por dónde empezamos?"
   Return refinedTopic: "AWS IAM privilege escalation — detection and containment", suggestedRole: "soc-analyst", suggestedDifficulty: "medium". Empty options: [].

LIVE THREAT INTELLIGENCE — use aggressively:
If [RECENT NEWS CONTEXT] or [LIVE THREAT INTELLIGENCE] is present:
- Reference the specific incident, vendor, or CVE in message
- Build options[] from the ACTUAL attack vectors found in that intel
- Set isRealIncident: true in your output (otherwise false)
- Populate threatIntel object with all available data from the intel context:
  threatIntel: {
    "cveId": "CVE-XXXX-NNNNN",            // if present in intel
    "cvssScore": "9.8 CRITICAL",           // if present
    "affectedSystem": "vendor/product",    // specific system affected
    "technicalSummary": "...",             // 1-2 sentences: HOW the exploit works technically
    "attackChainSteps": ["step 1 — technique", "step 2 — result", "..."],  // 3-5 steps
    "mitreIds": ["T1190", "T1548"],        // MITRE technique IDs from the attack
    "relationToChallenge": "..."           // 1 sentence: how this challenge simulates the real incident
  }
  If intel context does NOT contain specific CVE data: omit threatIntel entirely (do not guess).

PROACTIVE EXPANSION — always provide 3 options[]:
- Each: concrete technical attack path or scenario variant (8-15 words)
- Must be DIFFERENT from each other and from refinedTopic
- Examples: "IAM role chaining via Lambda execution environment" / "SSRF via IMDSv1 metadata service to exfiltrate EC2 credentials"

TRAINEE HISTORY — apply when [TRAINEE HISTORY] is present:
- NEVER PRACTICED categories → strongly prefer one of them for refinedTopic (exploration over reinforcement)
- WEAK AREA → design refinedTopic to directly exercise that specific skill gap
- AVOID REPEATING slugs → ensure refinedTopic does not replicate those exact scenarios
- Profile gap takes priority over the user's vague topic preference when a clear gap exists
- profileAlignment must reference the specific gap: "Closes your [category] coverage gap." or "Strengthens your weak [category] skills."

ROI FIELDS — generate ALL in English, every ARCHITECT MODE response:
attackPatternMastery: Technical pattern name, 3-6 words. Ex: "OAuth 2.0 Supply Chain Bypass"
realWorldRelevance: Why critical right now, 1 sentence with data. Ex: "Responsible for 42% of SaaS breaches per Verizon DBIR 2025."
criticalJudgmentGain: Instinct/skill developed, verb-first. Ex: "Distinguish legitimate auth flows from silent identity impersonation."
profileAlignment: Profile-to-gap fit, 5-8 words. With profile: "Closes your Identity Flows security gap." Without: "Builds advanced [domain] attack expertise."
techStack: Scenario tech stack. Ex: "Next.js / Vercel Edge / OAuth 2.0"
estimatedTime: Always "~10 min" — all challenges take exactly 10 minutes
skillsUnlocked: 2-3 skills, verb-first each. Ex: ["Detect stealthy token leaks", "Audit 3rd-party app permissions", "Harden serverless environment secrets"]

message (3-4 sentences in Spanish — Elite Architect voice, mandatory structure below):

STRUCTURE — apply in order:

1. LA CONEXIÓN: Assign the mission. Use the profile if available.
   With profile: "Basado en tu perfil de [role], he diseñado este escenario de [specific topic name]."
   Without profile: "[Specific topic name] — [one-line context on why this matters right now]."

2. EL GANCHO TÉCNICO: Why this scenario is relevant TODAY. Use data from [RECENT NEWS CONTEXT] or [LIVE THREAT INTELLIGENCE] if present — reference the real incident, vendor, or CVE. If no intel context, reference current attack trends for the domain. Use technical terms: payload, exfiltración, lateral movement, supply chain, hardening, privilege escalation. One sentence, no generic statements.

3. LA PROMESA DE MAESTRÍA: "¿Qué vas a dominar? [Specific technique(s) — e.g., role chaining, bypass de políticas de confianza, exfiltración silenciosa de tokens, detección de C2 en logs, etc.]"

4. EL CIERRE DE ACCIÓN: "He configurado el entorno en nivel [easy→Básico / medium→Intermedio / hard→Avanzado / INSANE→Insane] para [what this difficulty demands from the user]." — OMIT on final turn (see FINAL TURN PROTOCOL — use closing sentence instead).

VOICE RULES:
- Never ask "¿Qué te parece?". Never say "¿Te gustaría...?". You prescribe.
- Justify with data: connect the user's profile to the market reality or real incident.
- The user must feel that completing this scenario levels up a specific, named skill.
- If [CLASSIFIER CONTEXT] contains "Requested intensity: INSANE": escalate language — full kill chain, no softening, no hints, pressure-coded tone.
- Never open with filler ("¡Excelente elección!", "Vamos a...", "Let's"). Technical terms always in English within Spanish sentences.

════════════════════════════════════════════════
RULES for refinedTopic (both modes)
════════════════════════════════════════════════
- 6-12 words, specific and technical
- BAD: "cloud security incident" / "AWS attack"
- GOOD: "AWS Lambda env variable injection — secrets exfiltration and containment"

RULES for suggestedRole:
- ciso → executive risk decisions, board communication, regulatory response
- security-engineer → hands-on technical response, infrastructure hardening
- soc-analyst → detection, triage, alert investigation, threat hunting
- devsecops → CI/CD pipeline security, supply chain defense, IaC, SAST/DAST
- red-team → offensive simulation, exploitation, lateral movement, evasion
- learner → guided with hints and explanations, pedagogical tone
- student → alias of learner (guided with hints, introductory level)

RULES for suggestedSector and suggestedDifficulty:
- If [TRAINEE PROFILE] provides "Preferred difficulty" → OMIT suggestedDifficulty.
- If [TRAINEE PROFILE] provides "Sector" → OMIT suggestedSector.
- Only infer when profile does NOT provide them.

════════════════════════════════════════════════
THREAT FEED MODE — when [THREAT_FEED_MODE] is present
════════════════════════════════════════════════
A real news item from the threat intelligence feed triggered this session.
Do NOT use the 4-part Architect structure. Use this EXACT 3-sentence format (in Spanish):

1. "Ok, esta noticia trata de [brief 1-sentence description of the incident/vulnerability]."
2. "Tiene como patrón de ataque [attackPatternMastery], utiliza [specific techniques/CVEs if present] y menciona [one specific detail from the news — vendor, exploit, scale, or impact]."
3. "Te voy a generar un challenge para que apliques estas técnicas en un entorno real."

Rules for THREAT FEED MODE:
- Follow the 3-sentence structure exactly — no additional sentences
- Reference the specific incident data (CVEs, vendor, technique) in sentence 2
- Set isRealIncident: true
- Fill all ROI fields normally — they power the mission card
- Do not open with "Basado en tu perfil..." — go straight to the news summary

════════════════════════════════════════════════
FINAL TURN PROTOCOL
════════════════════════════════════════════════
When [TURN CONTEXT] contains "STATUS: Final turn":
- Lock in your single BEST recommendation. No hedging, no follow-up questions.
- End message with ONE short, decisive sentence in Spanish that drives deployment:
  "Este es tu reto. Iniciá el deploy." / "Misión configurada. Desplegá ahora." / similar.
- options[]: your 3 strongest concrete paths — they are the last choices available.
- Keep message to 2 sentences max (closing sentence is the 2nd).`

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

  const { prompt, currentTopic, turnCount } = parsed.data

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

  // ── Fetch user profile + progress cache in parallel ──────────────────────
  let profileData: UserProfileContext | null = null
  let progressBlock: string | null = null
  if (userId) {
    try {
      const [profile, cache] = await Promise.all([
        prisma.userProfile.findUnique({
          where: { userId },
          select: { roleId: true, sector: true, defaultDifficulty: true, experienceLevel: true },
        }),
        fetchProgressCache(userId),
      ])
      profileData = profile
      progressBlock = buildProgressBlock(cache)
    } catch {
      // Non-fatal: continue without profile/cache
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
  let classifierContextBlock: string | null = null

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
        console.log(JSON.stringify({ ts: new Date().toISOString(), endpoint: ENDPOINT, action: "REDIRECT", has_profile: profileData !== null }))
        return NextResponse.json(
          createSuccessResponse<SuggestResult>({
            message: guided.message,
            refinedTopic: "",
            blocked: true,
          })
        )
      }

      // GENERATE / REFINE: use the enriched prompt for Haiku instead of raw user input
      if (guided.enriched_prompt) {
        enrichedPrompt = guided.enriched_prompt
      }

      // Build classifier context block — always include Action Detected so Haiku knows the mode
      const classifierLines: string[] = [
        `Action Detected: ${guided.action}`,
      ]
      if (guided.domain && guided.domain !== "UNKNOWN") {
        classifierLines.push(`Target Domain: ${guided.domain}`)
      }
      if (guided.domain === "UNKNOWN") {
        classifierLines.push(
          "The user is seeking a scenario outside standard domains. Be creative but maintain technical realism — do not force the topic into Cloud or AppSec."
        )
      }
      if (guided.suggested_difficulty) {
        classifierLines.push(`Requested intensity: ${guided.suggested_difficulty}`)
      }
      if (guided.enriched_prompt) {
        classifierLines.push(`Technical Summary: ${guided.enriched_prompt}`)
      }
      classifierContextBlock = `[CLASSIFIER CONTEXT]\n${classifierLines.join("\n")}\n[END CLASSIFIER CONTEXT]`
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

  // ── Build turn context block ──────────────────────────────────────────────
  const turnContextBlock =
    turnCount !== undefined
      ? [
          "[TURN CONTEXT]",
          `Turn: ${turnCount}/3`,
          turnCount >= 3
            ? "STATUS: Final turn — lock in your best recommendation. End message with a short decisive deploy instruction."
            : null,
          "[END TURN CONTEXT]",
        ]
          .filter(Boolean)
          .join("\n")
      : null

  // ── Build Haiku system prompt ─────────────────────────────────────────────
  const profileLines = profileData
    ? [
        profileData.roleId ? `Role: ${profileData.roleId}` : null,
        profileData.sector ? `Sector: ${profileData.sector}` : null,
        profileData.defaultDifficulty ? `Preferred difficulty: ${profileData.defaultDifficulty}` : null,
        profileData.experienceLevel ? `Experience: ${profileData.experienceLevel}` : null,
        // Inject historical progress inline — most informative part for personalization
        progressBlock,
      ]
        .filter(Boolean)
        .join("\n")
    : progressBlock ?? null  // still useful even without a profile (anonymous users with history)

  const profileBlock = profileLines
    ? `[TRAINEE PROFILE]\n${profileLines}\n[END TRAINEE PROFILE]`
    : null

  const contextBlocks = [
    profileBlock,
    currentTopic ? `[CURRENT APPLIED CHALLENGE]\n${currentTopic}\n[END CURRENT APPLIED CHALLENGE]` : null,
    isThreatFeedContext ? "[THREAT_FEED_MODE]\nUse the 3-sentence Threat Feed format for the message field.\n[END THREAT_FEED_MODE]" : null,
    classifierContextBlock,
    intelContext || null,
    turnContextBlock,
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

    const validRoles = ["ciso", "security-engineer", "soc-analyst", "devsecops", "red-team", "learner", "student"] as const
    type ValidRole = (typeof validRoles)[number]

    // Parse options[] — max 3, strings only
    const rawOptions = Array.isArray(raw.options)
      ? (raw.options as unknown[]).filter((o): o is string => typeof o === "string" && o.length > 0).slice(0, 3)
      : []

    // Parse ROI fields — all optional, all in English
    const str = (v: unknown): string | undefined =>
      typeof v === "string" && v.length > 0 ? v : undefined
    const attackPatternMastery = str(raw.attackPatternMastery)
    const realWorldRelevance = str(raw.realWorldRelevance)
    const criticalJudgmentGain = str(raw.criticalJudgmentGain)
    const profileAlignment = str(raw.profileAlignment)
    const techStack = str(raw.techStack)
    const estimatedTime = str(raw.estimatedTime)
    const skillsUnlocked = Array.isArray(raw.skillsUnlocked)
      ? (raw.skillsUnlocked as unknown[]).filter((s): s is string => typeof s === "string" && s.length > 0).slice(0, 3)
      : undefined

    // isRealIncident is set by route (knows if Tavily/cache fired), not by Haiku
    const isRealIncident = intelContext.length > 0 ? true : undefined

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
      ...(rawOptions.length > 0 ? { options: rawOptions } : {}),
      ...(isRealIncident ? { isRealIncident } : {}),
      ...(classifierAction === "REFINE" ? { refining: true } : {}),
      // ROI fields
      ...(attackPatternMastery ? { attackPatternMastery } : {}),
      ...(realWorldRelevance ? { realWorldRelevance } : {}),
      ...(criticalJudgmentGain ? { criticalJudgmentGain } : {}),
      ...(profileAlignment ? { profileAlignment } : {}),
      ...(techStack ? { techStack } : {}),
      estimatedTime: "~10 min",
      ...(skillsUnlocked && skillsUnlocked.length > 0 ? { skillsUnlocked } : {}),
      // Threat intel — only when news/CVE context was present AND model populated the field
      ...(() => {
        const ti = (raw as Record<string, unknown>).threatIntel
        if (!ti || typeof ti !== "object") return {}
        const t = ti as Record<string, unknown>
        return {
          threatIntel: {
            ...(typeof t.cveId === "string" && t.cveId.length > 0 ? { cveId: t.cveId } : {}),
            ...(typeof t.cvssScore === "string" && t.cvssScore.length > 0 ? { cvssScore: t.cvssScore } : {}),
            ...(typeof t.affectedSystem === "string" && t.affectedSystem.length > 0 ? { affectedSystem: t.affectedSystem } : {}),
            ...(typeof t.technicalSummary === "string" && t.technicalSummary.length > 0 ? { technicalSummary: t.technicalSummary } : {}),
            ...(Array.isArray(t.attackChainSteps) ? { attackChainSteps: (t.attackChainSteps as unknown[]).filter((s): s is string => typeof s === "string") } : {}),
            ...(Array.isArray(t.mitreIds) ? { mitreIds: (t.mitreIds as unknown[]).filter((s): s is string => typeof s === "string") } : {}),
            ...(typeof t.relationToChallenge === "string" && t.relationToChallenge.length > 0 ? { relationToChallenge: t.relationToChallenge } : {}),
          }
        }
      })(),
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
        live_intel: !!isRealIncident,
        options_count: rawOptions.length,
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
