/**
 * API Route: GET /api/team/[teamId]/invitations | POST /api/team/[teamId]/invitations
 *
 * GET  — Lists all pending invitations for the team (owner only).
 * POST — Creates a new invitation (owner only).
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth, requireTeamOwner } from "@/lib/middleware/team-auth"
import { listInvitations, createInvitation } from "@/lib/services/invitation-service"
import { createInvitationSchema } from "@/lib/validations/team"

type RouteParams = { params: Promise<{ teamId: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const { teamId } = await params
  const ENDPOINT = `GET /api/team/${teamId}/invitations`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const ownership = await requireTeamOwner(auth.userId, teamId)
    if (ownership instanceof NextResponse) return ownership

    const invitations = await listInvitations(teamId)

    return NextResponse.json(createSuccessResponse(invitations), { status: 200 })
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
  const ENDPOINT = `POST /api/team/${teamId}/invitations`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const ownership = await requireTeamOwner(auth.userId, teamId)
    if (ownership instanceof NextResponse) return ownership

    const body: unknown = await request.json()
    const result = createInvitationSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid input", result.error.flatten()),
        { status: 400 }
      )
    }

    const invitation = await createInvitation(teamId, result.data)

    return NextResponse.json(createSuccessResponse(invitation), { status: 201 })
  } catch (error) {
    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
