/**
 * API Route: GET /api/team/[teamId]/members
 *
 * GET — Lists all members of the team (member or owner access required).
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth, requireTeamMember } from "@/lib/middleware/team-auth"
import { prisma } from "@/lib/db/client"
import type { TeamMember } from "@/types/team"

type RouteParams = { params: Promise<{ teamId: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const { teamId } = await params
  const ENDPOINT = `GET /api/team/${teamId}/members`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const membership = await requireTeamMember(auth.userId, teamId)
    if (membership instanceof NextResponse) return membership

    const records = await prisma.teamMember.findMany({
      where: { teamId },
      orderBy: { joinedAt: "asc" },
    })

    const members: TeamMember[] = records.map((record) => ({
      id: record.id,
      teamId: record.teamId,
      userId: record.userId,
      role: record.role as TeamMember["role"],
      joinedAt: record.joinedAt.toISOString(),
    }))

    return NextResponse.json(createSuccessResponse(members), { status: 200 })
  } catch (error) {
    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
