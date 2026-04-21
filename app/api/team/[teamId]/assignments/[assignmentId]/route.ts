/**
 * API Route: GET /api/team/[teamId]/assignments/[assignmentId]
 *
 * GET — Returns full assignment detail with results and targets (member access).
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth, requireTeamMember } from "@/lib/middleware/team-auth"
import { getAssignment } from "@/lib/services/assignment-service"

type RouteParams = { params: Promise<{ teamId: string; assignmentId: string }> }

export async function GET(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const { teamId, assignmentId } = await params
  const ENDPOINT = `GET /api/team/${teamId}/assignments/${assignmentId}`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const membership = await requireTeamMember(auth.userId, teamId)
    if (membership instanceof NextResponse) return membership

    const data = await getAssignment(assignmentId, teamId)

    if (!data) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.NOT_FOUND, "Assignment not found"),
        { status: 404 }
      )
    }

    return NextResponse.json(createSuccessResponse(data), { status: 200 })
  } catch (error) {
    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
