/**
 * API Route: PATCH /api/team/[teamId] | DELETE /api/team/[teamId]
 *
 * PATCH  — Updates team name/description (owner only).
 * DELETE — Deletes the team (owner only).
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth, requireTeamOwner } from "@/lib/middleware/team-auth"
import { updateTeam } from "@/lib/services/team-service"
import { updateTeamSchema } from "@/lib/validations/team"
import { prisma } from "@/lib/db/client"

type RouteParams = { params: Promise<{ teamId: string }> }

export async function PATCH(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const { teamId } = await params
  const ENDPOINT = `PATCH /api/team/${teamId}`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const ownership = await requireTeamOwner(auth.userId, teamId)
    if (ownership instanceof NextResponse) return ownership

    const body: unknown = await request.json()
    const result = updateTeamSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid input", result.error.flatten()),
        { status: 400 }
      )
    }

    const team = await updateTeam(teamId, result.data)

    return NextResponse.json(createSuccessResponse(team), { status: 200 })
  } catch (error) {
    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const { teamId } = await params
  const ENDPOINT = `DELETE /api/team/${teamId}`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const ownership = await requireTeamOwner(auth.userId, teamId)
    if (ownership instanceof NextResponse) return ownership

    await prisma.team.delete({ where: { id: teamId } })

    return NextResponse.json(createSuccessResponse({ deleted: true }), { status: 200 })
  } catch (error) {
    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
