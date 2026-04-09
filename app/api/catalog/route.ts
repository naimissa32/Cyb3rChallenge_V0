/**
 * GET /api/catalog
 *
 * Returns catalog challenges filtered by category, difficulty, stack, or role.
 * Only returns challenges with isCatalog=true.
 */

import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { prisma } from "@/lib/db/client"
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"
import { catalogListQuerySchema } from "@/lib/validations/catalog"
import type { CatalogChallenge, InspiredBy } from "@/types/catalog"
import type { Prisma } from "@prisma/client"

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url)
    const rawQuery = Object.fromEntries(searchParams.entries())

    const parsed = catalogListQuerySchema.safeParse(rawQuery)
    if (!parsed.success) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          "Invalid query parameters",
          parsed.error.flatten()
        ),
        { status: 400 }
      )
    }

    const { category, difficulty, stack, role, limit, cursor } = parsed.data

    // Build where clause
    const where: Prisma.SimulationScenarioWhereInput = {
      isCatalog: true,
      status: { not: "archived" },
    }

    if (category) where.category = category
    if (difficulty) where.difficulty = difficulty
    if (stack) where.relevantStacks = { has: stack }
    if (role) where.relevantRoles = { has: role }

    const select = {
      id: true,
      slug: true,
      title: true,
      subtitle: true,
      difficulty: true,
      category: true,
      inspiredCve: true,
      inspiredSource: true,
      inspiredUrl: true,
      inspiredHeadline: true,
      tags: true,
      relevantStacks: true,
      relevantRoles: true,
      playCount: true,
      avgScore: true,
    } as const

    const scenarios = await prisma.simulationScenario.findMany({
      where,
      take: limit + 1,
      orderBy: [
        { playCount: "desc" },
        { createdAt: "desc" },
      ],
      select,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    })

    // Determine next cursor
    const hasMore = scenarios.length > limit
    const items = hasMore ? scenarios.slice(0, limit) : scenarios
    const nextCursor = hasMore ? items[items.length - 1]?.id ?? null : null

    // Map to CatalogChallenge type
    const challenges: CatalogChallenge[] = items.map((s) => {
      const inspiredBy: InspiredBy = {
        cve: s.inspiredCve ?? null,
        source: s.inspiredSource ?? "",
        sourceUrl: s.inspiredUrl ?? "",
        headline: s.inspiredHeadline ?? "",
      }

      return {
        id: s.id,
        slug: s.slug,
        title: s.title,
        subtitle: s.subtitle ?? "",
        difficulty: s.difficulty as "easy" | "medium" | "hard",
        category: s.category as CatalogChallenge["category"],
        estimatedMinutes: 10,
        inspiredBy,
        tags: s.tags,
        relevantStacks: s.relevantStacks,
        relevantRoles: s.relevantRoles,
        playCount: s.playCount,
        avgScore: s.avgScore,
      }
    })

    // Get total count for the current filter
    const total = await prisma.simulationScenario.count({ where })

    return NextResponse.json(
      createSuccessResponse({
        challenges,
        nextCursor,
        total,
      })
    )
  } catch (error) {
    console.error("[GET /api/catalog]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to fetch catalog"),
      { status: 500 }
    )
  }
}
