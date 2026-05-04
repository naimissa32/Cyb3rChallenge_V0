/**
 * API Route: POST /api/simulation/generate
 *
 * Generates a dynamic simulation scenario from a topic.
 * Pipeline: research → scenario generation → validation → response.
 */

import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { checkRateLimit } from "@/lib/middleware/rate-limit"
import { logger, LogCategory } from "@/lib/utils/logger"
import { performResearch } from "@/lib/research/research-agent"
import { generateScenario } from "@/lib/simulation/scenario-generator"
import { createClient } from "@/lib/supabase/server"
import { prisma } from "@/lib/db/client"
import { fetchProgressCache } from "@/lib/simulation/progress-cache"
import { findBestMatchForTopic } from "@/lib/mitre/nist-mapping-catalog"
import type { ScenarioGenerationInput } from "@/types/simulation"

const ENDPOINT = "/api/simulation/generate"

// Allow Vercel to run this function up to 5 minutes (Pro tier max).
export const maxDuration = 300

// Timeout per difficulty — GPT-4.1 with 14-section prompt (incl. S0+S3b) takes longer.
// Medium observed at ~104s pre-S0/S3b; new sections add ~30-60s. 240s gives safe margin.
const GENERATION_TIMEOUT_MS: Record<string, number> = {
  easy:   60_000,  // ~25-35s GPT-4.1 on 12 sections (no S0/S3b/keyLearnings)
  medium: 150_000, // ~80-100s GPT-4.1 + educational Haiku runs in parallel
  hard:   200_000, // hard = more nodes/edges but still 12 sections; parallel enrichment
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error(`Scenario generation timed out after ${ms / 1000}s`)),
        ms
      )
    ),
  ])
}

async function refundQuota(userId: string): Promise<void> {
  try {
    await prisma.userSubscription.updateMany({
      where: { userId, freeGenerationsUsed: { gt: 0 } },
      data: { freeGenerationsUsed: { decrement: 1 } },
    })
  } catch (err) {
    logger.warn(LogCategory.API, "simulation_generate_post", "Failed to refund quota after generation error", {
      error: err instanceof Error ? err : new Error(String(err)),
    })
  }
}

// Anti-bot burst protection (invisible to users — monthly cap is the real limit)
const RATE_LIMIT_CONFIG = {
  maxRequests: 10,
  windowMs: 60 * 60 * 1000,
}

// Generation limits per tier
const FREE_GENERATION_LIMIT = 1       // 1 lifetime (conversion hook)
const PRO_MONTHLY_LIMIT = 15          // 15/month
const TEAM_MONTHLY_LIMIT_PER_SEAT = 30 // 30/seat/month

const requestSchema = z.object({
  topic: z.string().min(3).max(500).trim(),
  role: z.enum(["soc-analyst", "security-engineer", "devsecops", "red-team", "ciso", "learner", "student"]).optional(),
  sector: z.string().max(100).trim().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  focus: z.array(z.string().max(100)).max(5).optional(),
  context: z.string().max(500).trim().optional(),
})

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // Auth + subscription quota check
    const supabase = await createClient()
    if (!supabase) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.UNAUTHORIZED, "Authentication required"),
        { status: 401 }
      )
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.UNAUTHORIZED, "Authentication required"),
        { status: 401 }
      )
    }

    let subscription = await prisma.userSubscription.findUnique({
      where: { userId: user.id },
      select: { tier: true, status: true, freeGenerationsUsed: true, isAdmin: true, teamSeats: true },
    })

    if (!subscription) {
      await prisma.userSubscription.create({
        data: { userId: user.id, tier: "free", status: "active" },
      })
      subscription = { tier: "free", status: "active", freeGenerationsUsed: 0, isAdmin: false, teamSeats: 0 }
    }

    // Admin users bypass all tier limits
    const isAdmin = subscription.isAdmin === true
    const activeTier = subscription.status === "active" ? subscription.tier : "free"

    if (!isAdmin) {
      // Pro/Team: monthly limit
      if (activeTier === "pro" || activeTier === "team") {
        const now = new Date()
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
        const monthlyCount = await prisma.simulationScenario.count({
          where: {
            creatorId: user.id,
            createdAt: { gte: startOfMonth },
          },
        })

        // Team limit = seats × 30 (minimum 1 seat to avoid 0)
        const seats = activeTier === "team" ? Math.max(1, subscription.teamSeats ?? 1) : 1
        const monthlyLimit = activeTier === "team" ? TEAM_MONTHLY_LIMIT_PER_SEAT * seats : PRO_MONTHLY_LIMIT

        if (monthlyCount >= monthlyLimit) {
          return NextResponse.json(
            createErrorResponse(
              ApiErrorCode.FORBIDDEN,
              `You've reached your monthly limit of ${monthlyLimit} generations. Your quota resets on the 1st of next month.`,
              { tier: activeTier, limit: monthlyLimit, used: monthlyCount }
            ),
            { status: 403 }
          )
        }
      }
    }

    // Rate limit
    const rateLimitResult = await checkRateLimit(request, ENDPOINT, RATE_LIMIT_CONFIG)
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.RATE_LIMIT_EXCEEDED,
          `Rate limit exceeded. Maximum ${RATE_LIMIT_CONFIG.maxRequests} scenarios per hour. Retry in ${rateLimitResult.retryAfter} seconds.`
        ),
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimitResult.retryAfter),
            "X-RateLimit-Remaining": String(rateLimitResult.remaining ?? 0),
          },
        }
      )
    }

    // ── Atomic quota pre-check (free tier only) ───────────────────────────────
    // Uses a single UPDATE … WHERE freeGenerationsUsed < limit to atomically
    // claim one generation slot. If 0 rows are affected the quota is already
    // exhausted — no SELECT race condition possible.
    let quotaConsumed = false
    if (!isAdmin && activeTier === "free") {
      const claimed = await prisma.userSubscription.updateMany({
        where: {
          userId: user.id,
          freeGenerationsUsed: { lt: FREE_GENERATION_LIMIT },
        },
        data: { freeGenerationsUsed: { increment: 1 } },
      })

      if (claimed.count === 0) {
        return NextResponse.json(
          createErrorResponse(
            ApiErrorCode.FORBIDDEN,
            "You've used your free AI generation. Upgrade to Pro for 15 custom scenarios per month.",
            { tier: "free", limit: FREE_GENERATION_LIMIT, upgradeUrl: "/billing" }
          ),
          { status: 403 }
        )
      }

      quotaConsumed = true
    }

    // Parse and validate body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Request body must be valid JSON"),
        { status: 400 }
      )
    }

    const parsed = requestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          "Invalid request parameters",
          parsed.error.flatten()
        ),
        { status: 400 }
      )
    }

    logger.info(LogCategory.API, "simulation_generate_post", "Scenario generation request received", {
      data: { topic: parsed.data.topic, role: parsed.data.role, sector: parsed.data.sector, difficulty: parsed.data.difficulty },
    })

    // Research + user profile + recent sessions + progress cache in parallel (no added latency)
    const [research, recentSessions, userProfile, progressCache] = await Promise.all([
      performResearch({
        topic: parsed.data.topic,
        keywords: [parsed.data.topic, parsed.data.sector ?? "cybersecurity", "incident response"],
        focus: "all",
      }),
      prisma.simulationSession.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          speed: true,
          methodology: true,
          riskAssess: true,
          techDepth: true,
          communication: true,
        },
      }),
      prisma.userProfile.findUnique({
        where: { userId: user.id },
        select: { sector: true, companySize: true, regulations: true, roleId: true, defaultDifficulty: true, experienceLevel: true },
      }),
      fetchProgressCache(user.id),
    ])

    // Build personalization context from progress cache — injected into ScenarioGenerationInput
    // so the scenario generator can reinforce weak areas and avoid already-covered categories.
    const progressContext: string[] = []
    if (progressCache) {
      if (progressCache.weakestCategory) {
        progressContext.push(`User is weakest in: ${progressCache.weakestCategory}`)
      }
      if (progressCache.untouchedCategories.length > 0) {
        progressContext.push(`Never practiced: ${progressCache.untouchedCategories.slice(0, 4).join(", ")}`)
      }
      if (progressCache.recentSlugs.length > 0) {
        progressContext.push(`Avoid repeating: ${progressCache.recentSlugs.slice(0, 3).join(", ")}`)
      }
    }
    const personalizationContext = progressContext.length > 0 ? progressContext.join(". ") + "." : undefined

    const input: ScenarioGenerationInput = {
      topic: parsed.data.topic,
      role: parsed.data.role ?? (userProfile?.roleId as ScenarioGenerationInput["role"] | undefined),
      sector: parsed.data.sector,
      difficulty: parsed.data.difficulty ?? (userProfile?.defaultDifficulty as ScenarioGenerationInput["difficulty"] | undefined),
      focus: parsed.data.focus,
      context: parsed.data.context ?? personalizationContext,
      seniority: userProfile?.experienceLevel as ScenarioGenerationInput["seniority"] | undefined,
    }

    if (!research.validated) {
      logger.warn(LogCategory.API, "simulation_generate_post", "Research returned no validated data", {
        data: { topic: input.topic, sourcesCount: research.metadata.sourcesCount },
      })
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.INTERNAL_ERROR,
          "Could not gather enough threat intelligence for this topic. Try a more specific topic."
        ),
        { status: 422 }
      )
    }

    // MITRE ATT&CK auto-inference — anchors artifacts, IoCs and traps for this topic
    const nistMapping = findBestMatchForTopic(input.topic) ?? undefined
    if (nistMapping) {
      logger.info(LogCategory.API, "simulation_generate_post", "MITRE technique inferred from topic", {
        data: { techniqueId: nistMapping.techniqueId, techniqueName: nistMapping.techniqueName, topic: input.topic },
      })
    }

    // Generation phase — wrapped in timeout to prevent quota loss on Vercel cutoff
    const difficulty = input.difficulty ?? "medium"
    const timeoutMs = GENERATION_TIMEOUT_MS[difficulty] ?? GENERATION_TIMEOUT_MS.medium

    let result: Awaited<ReturnType<typeof generateScenario>>
    try {
      result = await withTimeout(
        generateScenario(input, research, {
          preferredProvider: "auto",
          nistMapping,
          userProfiles: recentSessions.length >= 3
            ? recentSessions.map(s => ({
                speed: s.speed,
                methodology: s.methodology,
                riskAssessment: s.riskAssess,
                technicalDepth: s.techDepth,
                communication: s.communication,
              }))
            : undefined,
          sector: userProfile?.sector ?? input.sector,
          companySize: userProfile?.companySize,
          regulations: userProfile?.regulations ?? [],
          seniority: input.seniority,
        }),
        timeoutMs
      )
    } catch (genError) {
      // Refund the pre-consumed quota so the user is not penalized
      if (quotaConsumed) await refundQuota(user.id)
      throw genError
    }

    if (!result.success || !result.scenario) {
      if (quotaConsumed) await refundQuota(user.id)
      logger.error(LogCategory.API, "simulation_generate_post", "Scenario generation failed", {
        data: { error: result.error },
      })

      // Graceful fallback: suggest catalog challenges instead of a raw error
      const fallbackScenarios = await prisma.simulationScenario.findMany({
        where: { status: "published" },
        select: { id: true, slug: true, title: true, category: true, difficulty: true },
        orderBy: { playCount: "desc" },
        take: 3,
      })

      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.INTERNAL_ERROR,
          "We couldn't generate your challenge right now. Try one of our suggested scenarios while we fix this.",
          { suggestions: fallbackScenarios }
        ),
        { status: 500 }
      )
    }

    logger.info(LogCategory.API, "simulation_generate_post", "Scenario generated successfully", {
      data: {
        scenarioId: result.scenario.id,
        provider: result.provider,
        nodeCount: result.scenario.nodes.length,
        framework: result.framework,
        rubricSource: result.rubric?.source,
        mitreTechniqueId: result.mitreTechniqueId,
        mitreTacticId: result.mitreTacticId,
      },
    })

    // Persist rubric to DB async — do not block the response
    if (result.rubric) {
      const scenarioDbId = result.scenario.id
      prisma.simulationScenario.findUnique({ where: { slug: scenarioDbId }, select: { id: true } })
        .then((dbScenario) => {
          if (dbScenario && result.rubric) {
            return prisma.scenarioRubric.upsert({
              where: { scenarioId: dbScenario.id },
              create: {
                scenarioId: dbScenario.id,
                framework: result.rubric.framework,
                frameworkVersion: result.rubric.frameworkVersion,
                rubricData: JSON.stringify(result.rubric),
                source: result.rubric.source,
              },
              update: {
                rubricData: JSON.stringify(result.rubric),
                source: result.rubric.source,
              },
            })
          }
        })
        .catch((err: unknown) => {
          logger.warn(LogCategory.API, "simulation_generate_post", "Failed to persist rubric (non-critical)", {
            error: err instanceof Error ? err : new Error(String(err)),
          })
        })
    }

    return NextResponse.json(
      createSuccessResponse(
        { scenario: result.scenario, rubric: result.rubric, framework: result.framework },
        "Scenario generated successfully"
      ),
      { status: 201 }
    )
  } catch (error) {
    logger.error(LogCategory.API, "simulation_generate_post", "Unexpected error during scenario generation", {
      error: error instanceof Error ? error : new Error(String(error)),
    })

    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
