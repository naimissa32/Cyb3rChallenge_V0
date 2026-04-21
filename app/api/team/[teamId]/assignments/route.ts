/**
 * API Route: GET /api/team/[teamId]/assignments
 *            POST /api/team/[teamId]/assignments
 *
 * GET  — Lists assignments for the team (member access).
 * POST — Creates a new assignment (owner only).
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth, requireTeamMember, requireTeamOwner } from "@/lib/middleware/team-auth"
import { createAssignment, listAssignments } from "@/lib/services/assignment-service"
import { createAssignmentSchema, assignmentListQuerySchema } from "@/lib/validations/team"

type RouteParams = { params: Promise<{ teamId: string }> }

export async function GET(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const { teamId } = await params
  const ENDPOINT = `GET /api/team/${teamId}/assignments`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const membership = await requireTeamMember(auth.userId, teamId)
    if (membership instanceof NextResponse) return membership

    const { searchParams } = request.nextUrl
    const rawQuery = {
      status: searchParams.get("status") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      cursor: searchParams.get("cursor") ?? undefined,
    }

    const queryResult = assignmentListQuerySchema.safeParse(rawQuery)
    if (!queryResult.success) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          "Invalid query parameters",
          queryResult.error.flatten()
        ),
        { status: 400 }
      )
    }

    const data = await listAssignments(teamId, queryResult.data)

    return NextResponse.json(createSuccessResponse(data), { status: 200 })
  } catch (error) {
    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const { teamId } = await params
  const ENDPOINT = `POST /api/team/${teamId}/assignments`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const ownership = await requireTeamOwner(auth.userId, teamId)
    if (ownership instanceof NextResponse) return ownership

    const body: unknown = await request.json()
    const result = createAssignmentSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          "Invalid input",
          result.error.flatten()
        ),
        { status: 400 }
      )
    }

    const assignment = await createAssignment(teamId, auth.userId, result.data)

    return NextResponse.json(createSuccessResponse(assignment), { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Scenario not found")) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.NOT_FOUND, error.message),
        { status: 404 }
      )
    }

    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
