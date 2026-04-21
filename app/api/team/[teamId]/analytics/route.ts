/**
 * API Route: GET /api/team/[teamId]/analytics
 *
 * Returns aggregated performance analytics for a team.
 * Accessible to any team member (owner or member role).
 * Analytics data is cached for 60 seconds (ISR revalidation).
 */

import { NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth, requireTeamMember } from "@/lib/middleware/team-auth"
import { getTeamAnalytics } from "@/lib/services/team-analytics-service"

export const revalidate = 60

type RouteParams = { params: Promise<{ teamId: string }> }

export async function GET(
  _request: Request,
  { params }: RouteParams
): Promise<NextResponse> {
  const { teamId } = await params
  const ENDPOINT = `GET /api/team/${teamId}/analytics`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const membership = await requireTeamMember(auth.userId, teamId)
    if (membership instanceof NextResponse) return membership

    const analytics = await getTeamAnalytics(teamId)

    return NextResponse.json(createSuccessResponse(analytics), { status: 200 })
  } catch (error) {
    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
