/**
 * GET /api/simulation/scenarios — Browse the scenario library
 */

import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import { prisma } from "@/lib/db/client"
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"
import { scenarioListQuerySchema } from "@/lib/validations/simulation"
import type { ScenarioSummary } from "@/types/simulation-api"

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams)
    const query = scenarioListQuerySchema.safeParse(params)
    if (!query.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid query", query.error.flatten()),
        { status: 400 }
      )
    }

    const { difficulty, category, status, cursor, limit } = query.data

    const where: Record<string, unknown> = {}
    if (difficulty) where.difficulty = difficulty
    if (category) where.category = { contains: category }
    if (status) where.status = status
    else where.status = { not: "archived" }

    const scenarios = await prisma.simulationScenario.findMany({
      where,
      orderBy: [{ playCount: "desc" }, { createdAt: "desc" }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        difficulty: true,
        category: true,
        role: true,
        sector: true,
        status: true,
        playCount: true,
        avgScore: true,
        avgTimeSec: true,
        createdAt: true,
      },
    })

    const hasMore = scenarios.length > limit
    const items = scenarios.slice(0, limit)
    const nextCursor = hasMore ? items[items.length - 1]?.id : undefined

    const data: ScenarioSummary[] = items.map((s) => ({
      id: s.id,
      slug: s.slug,
      title: s.title,
      subtitle: s.subtitle,
      difficulty: s.difficulty as "easy" | "medium" | "hard",
      category: s.category,
      role: s.role,
      sector: s.sector,
      status: s.status as "generated" | "curated" | "archived",
      playCount: s.playCount,
      avgScore: s.avgScore,
      avgTimeSec: s.avgTimeSec,
      createdAt: s.createdAt.toISOString(),
    }))

    return NextResponse.json(
      createSuccessResponse({ scenarios: data, nextCursor })
    )
  } catch (error) {
    console.error("[GET /api/simulation/scenarios]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to fetch scenarios"),
      { status: 500 }
    )
  }
}
