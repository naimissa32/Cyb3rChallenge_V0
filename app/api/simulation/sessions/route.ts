/**
 * POST /api/simulation/sessions — Save a completed simulation session
 * GET  /api/simulation/sessions — Get user's session history
 */

import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import { prisma } from "@/lib/db/client"
import { getCurrentUser } from "@/lib/middleware/auth"
import { stringifyJsonField } from "@/lib/db/helpers"
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"
import { recomputePercentiles } from "@/lib/simulation/percentile-calculator"
import { upsertProgressCache } from "@/lib/simulation/progress-cache"
import { saveSessionSchema, sessionHistoryQuerySchema } from "@/lib/validations/simulation"
import type { SessionSummary } from "@/types/simulation-api"

// ─── POST: Save session ──────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const { user, error: authError } = await getCurrentUser()
    if (authError || !user) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.UNAUTHORIZED, "Authentication required"),
        { status: 401 }
      )
    }

    const body: unknown = await request.json()
    const result = saveSessionSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid input", result.error.flatten()),
        { status: 400 }
      )
    }

    const input = result.data

    // Find or create the scenario
    let scenario = await prisma.simulationScenario.findUnique({
      where: { slug: input.scenarioSlug },
    })

    if (!scenario && input.scenarioData) {
      scenario = await prisma.simulationScenario.create({
        data: {
          slug: input.scenarioSlug,
          title: input.scenarioTitle ?? input.scenarioSlug,
          subtitle: input.scenarioSubtitle ?? "",
          narrative: input.scenarioNarrative ?? "",
          difficulty: input.difficulty,
          category: input.scenarioCategory ?? "Security",
          role: input.scenarioRole ?? null,
          sector: input.scenarioSector ?? null,
          data: input.scenarioData,
          creatorId: user.id,
        },
      })
    }

    if (!scenario) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.NOT_FOUND, "Scenario not found and no data provided to create it"),
        { status: 404 }
      )
    }

    // Detect replay + fetch active role in parallel
    const [priorPlays, userProfile] = await Promise.all([
      prisma.simulationSession.count({
        where: { userId: user.id, scenarioId: scenario.id },
      }),
      prisma.userProfile.findUnique({
        where: { userId: user.id },
        select: { roleId: true },
      }),
    ])
    const isReplay = priorPlays > 0

    // Create session
    const session = await prisma.simulationSession.create({
      data: {
        scenarioId: scenario.id,
        userId: user.id,
        score: input.score,
        maxScore: input.maxScore,
        timeSec: input.timeSec,
        difficulty: input.difficulty,
        outcome: input.outcome,
        speed: input.skillProfile.speed,
        methodology: input.skillProfile.methodology,
        riskAssess: input.skillProfile.riskAssessment,
        techDepth: input.skillProfile.technicalDepth,
        communication: input.skillProfile.communication,
        actionLog: stringifyJsonField(input.actionLog) ?? "[]",
        actualSeq: stringifyJsonField(input.actualSequence) ?? "[]",
        optimalSeq: stringifyJsonField(input.optimalSequence) ?? "[]",
        // Personalization tracking
        scenarioCategory: scenario.category,
        hintCount: input.hintCount,
        isReplay,
        roleId: userProfile?.roleId ?? null,
      },
    })

    // Update scenario aggregates (play count, avg score, avg time)
    const aggregates = await prisma.simulationSession.aggregate({
      where: { scenarioId: scenario.id },
      _count: true,
      _avg: { score: true, timeSec: true },
    })

    await prisma.simulationScenario.update({
      where: { id: scenario.id },
      data: {
        playCount: aggregates._count,
        avgScore: aggregates._avg.score,
        avgTimeSec: aggregates._avg.timeSec,
      },
    })

    // Recompute percentiles for this scenario+difficulty bucket (non-blocking)
    recomputePercentiles(scenario.id, input.difficulty).catch(() => {
      // Silently swallow — percentile computation is best-effort
    })

    // Update personalization cache (non-blocking — failure cannot affect the response)
    upsertProgressCache({
      userId: user.id,
      scenarioId: scenario.id,
      scenarioSlug: input.scenarioSlug,
      scenarioCategory: scenario.category,
      score: input.score,
      maxScore: input.maxScore,
      timeSec: input.timeSec,
      outcome: input.outcome,
      speed: input.skillProfile.speed,
      methodology: input.skillProfile.methodology,
      riskAssess: input.skillProfile.riskAssessment,
      techDepth: input.skillProfile.technicalDepth,
      communication: input.skillProfile.communication,
    }).catch(() => { /* errors logged inside upsertProgressCache */ })

    return NextResponse.json(
      createSuccessResponse({ sessionId: session.id }),
      { status: 201 }
    )
  } catch (error) {
    console.error("[POST /api/simulation/sessions]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to save session"),
      { status: 500 }
    )
  }
}

// ─── GET: Session history ────────────────────────────────────────────────────

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { user, error: authError } = await getCurrentUser()
    if (authError || !user) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.UNAUTHORIZED, "Authentication required"),
        { status: 401 }
      )
    }

    const params = Object.fromEntries(request.nextUrl.searchParams)
    const query = sessionHistoryQuerySchema.safeParse(params)
    if (!query.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid query", query.error.flatten()),
        { status: 400 }
      )
    }

    const { cursor, limit } = query.data

    const sessions = await prisma.simulationSession.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: limit + 1, // Fetch one extra for cursor pagination
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: {
        scenario: {
          select: { title: true, category: true },
        },
      },
    })

    const hasMore = sessions.length > limit
    const items = sessions.slice(0, limit)
    const nextCursor = hasMore ? items[items.length - 1]?.id : undefined

    const data: SessionSummary[] = items.map((s) => ({
      id: s.id,
      scenarioId: s.scenarioId,
      scenarioTitle: s.scenario.title,
      scenarioCategory: s.scenario.category,
      score: s.score,
      maxScore: s.maxScore,
      timeSec: s.timeSec,
      difficulty: s.difficulty as "easy" | "medium" | "hard",
      outcome: s.outcome as "success" | "failed" | "timeout",
      speed: s.speed,
      methodology: s.methodology,
      riskAssess: s.riskAssess,
      techDepth: s.techDepth,
      communication: s.communication,
      scorePctl: s.scorePctl,
      createdAt: s.createdAt.toISOString(),
    }))

    return NextResponse.json(
      createSuccessResponse({ sessions: data, nextCursor })
    )
  } catch (error) {
    console.error("[GET /api/simulation/sessions]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to fetch sessions"),
      { status: 500 }
    )
  }
}
