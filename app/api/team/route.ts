/**
 * API Route: GET /api/team | POST /api/team
 *
 * GET  — Returns the team the current user owns or is a member of.
 * POST — Creates a new team (requires tier=team subscription).
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth, requireTeamTier } from "@/lib/middleware/team-auth"
import { getTeamByMembership, createTeam } from "@/lib/services/team-service"
import { createTeamSchema } from "@/lib/validations/team"

const ENDPOINT_GET = "GET /api/team"
const ENDPOINT_POST = "POST /api/team"

export async function GET(): Promise<NextResponse> {
  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const team = await getTeamByMembership(auth.userId)

    if (!team) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.NOT_FOUND, "No team found for this user"),
        { status: 404 }
      )
    }

    return NextResponse.json(createSuccessResponse(team), { status: 200 })
  } catch (error) {
    console.error(`[${ENDPOINT_GET}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const hasTier = await requireTeamTier(auth.userId)
    if (!hasTier) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.FORBIDDEN, "Team plan subscription required to create a team"),
        { status: 403 }
      )
    }

    const body: unknown = await request.json()
    const result = createTeamSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid input", result.error.flatten()),
        { status: 400 }
      )
    }

    const team = await createTeam(auth.userId, result.data)

    return NextResponse.json(createSuccessResponse(team), { status: 201 })
  } catch (error) {
    // Prisma unique constraint violation — user already owns a team
    if (
      error instanceof Error &&
      "code" in (error as unknown as Record<string, unknown>) &&
      (error as unknown as Record<string, unknown>).code === "P2002"
    ) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Ya tenés un equipo creado"),
        { status: 400 }
      )
    }

    console.error(`[${ENDPOINT_POST}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
