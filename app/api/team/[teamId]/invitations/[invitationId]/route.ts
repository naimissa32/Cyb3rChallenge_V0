/**
 * API Route: DELETE /api/team/[teamId]/invitations/[invitationId]
 *
 * DELETE — Revokes a pending invitation (owner only).
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth, requireTeamOwner } from "@/lib/middleware/team-auth"
import { revokeInvitation } from "@/lib/services/invitation-service"

type RouteParams = { params: Promise<{ teamId: string; invitationId: string }> }

export async function DELETE(
  _request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  const { teamId, invitationId } = await params
  const ENDPOINT = `DELETE /api/team/${teamId}/invitations/${invitationId}`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const ownership = await requireTeamOwner(auth.userId, teamId)
    if (ownership instanceof NextResponse) return ownership

    await revokeInvitation(invitationId, teamId)

    return NextResponse.json(createSuccessResponse({ revoked: true }), { status: 200 })
  } catch (error) {
    if (error instanceof Error && error.message === "Invitation not found in this team") {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.NOT_FOUND, "Invitation not found in this team"),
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
