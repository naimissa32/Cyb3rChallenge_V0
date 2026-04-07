/**
 * GET /api/simulation/analytics?scenarioId=xxx&difficulty=yyy
 *
 * Returns decision analytics for a scenario — aggregated from all sessions.
 * Used by the data flywheel to surface community patterns and auto-calibrate difficulty.
 */

import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import { z } from "zod"
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"
import { computeScenarioAnalytics } from "@/lib/simulation/decision-analytics"

const querySchema = z.object({
  scenarioId: z.string().min(1),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
})

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams)
    const result = querySchema.safeParse(params)
    if (!result.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid query", result.error.flatten()),
        { status: 400 }
      )
    }

    const { scenarioId, difficulty } = result.data
    const analytics = await computeScenarioAnalytics(scenarioId, difficulty)

    if (!analytics) {
      return NextResponse.json(
        createSuccessResponse({ analytics: null, reason: "Insufficient data (minimum 5 sessions required)" })
      )
    }

    return NextResponse.json(createSuccessResponse({ analytics }))
  } catch (error) {
    console.error("[GET /api/simulation/analytics]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to compute analytics"),
      { status: 500 }
    )
  }
}
