/**
 * API Route: DELETE /api/team/[teamId]/members/[memberId]
 *
 * DELETE — Removes a member from the team (owner only).
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth, requireTeamOwner } from "@/lib/middleware/team-auth"
import { removeMember } from "@/lib/services/team-service"

type RouteParams = { params: Promise<{ teamId: string; memberId: string }> }

export async function DELETE(
  _request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  const { teamId, memberId } = await params
  const ENDPOINT = `DELETE /api/team/${teamId}/members/${memberId}`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const ownership = await requireTeamOwner(auth.userId, teamId)
    if (ownership instanceof NextResponse) return ownership

    await removeMember(teamId, memberId)

    return NextResponse.json(createSuccessResponse({ removed: true }), { status: 200 })
  } catch (error) {
    // Service throws a known error when trying to remove the owner or when member not found
    if (error instanceof Error) {
      const message = error.message
      if (
        message === "Cannot remove the team owner" ||
        message === "Member not found in this team"
      ) {
        return NextResponse.json(
          createErrorResponse(ApiErrorCode.VALIDATION_ERROR, message),
          { status: 400 }
        )
      }
    }

    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
