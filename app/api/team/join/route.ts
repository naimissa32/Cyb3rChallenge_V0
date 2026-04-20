/**
 * API Route: POST /api/team/join
 *
 * POST — Accepts a team invitation via token (any authenticated user).
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth } from "@/lib/middleware/team-auth"
import { acceptInvitation } from "@/lib/services/invitation-service"
import { joinTeamSchema } from "@/lib/validations/team"

const ENDPOINT = "POST /api/team/join"

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const body: unknown = await request.json()
    const result = joinTeamSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid input", result.error.flatten()),
        { status: 400 }
      )
    }

    const { teamId } = await acceptInvitation(result.data.token, auth.userId)

    return NextResponse.json(createSuccessResponse({ teamId }), { status: 200 })
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Invitation not found, already used, or expired"
    ) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invitation not found, already used, or expired"),
        { status: 400 }
      )
    }

    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
