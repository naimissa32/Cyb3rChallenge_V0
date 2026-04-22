/**
 * GET  /api/team/[teamId]/profile — Get the team's IR profile and evaluation framework
 * PUT  /api/team/[teamId]/profile — Upsert the team's IR profile (owner only)
 *
 * The evaluationFramework is derived server-side from sector + regulations.
 * It is stored in TeamProfile and used to anchor scenario generation and rubric evaluation
 * to the correct framework for the team's organizational context.
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth, requireTeamMember, requireTeamOwner } from "@/lib/middleware/team-auth"
import { prisma } from "@/lib/db/client"
import { deriveEvaluationFramework } from "@/lib/simulation/framework-selector"
import { upsertTeamProfileSchema } from "@/lib/validations/team"
import type { TeamProfile } from "@/types/team"

type RouteParams = { params: Promise<{ teamId: string }> }

// ─── GET ─────────────────────────────────────────────────────────────────────

export async function GET(_request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const { teamId } = await params
  const ENDPOINT = `GET /api/team/${teamId}/profile`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const membership = await requireTeamMember(auth.userId, teamId)
    if (membership instanceof NextResponse) return membership

    const record = await prisma.teamProfile.findUnique({
      where: { teamId },
    })

    if (!record) {
      return NextResponse.json(
        createSuccessResponse(null, "Team profile not configured yet"),
        { status: 200 }
      )
    }

    const profile: TeamProfile = mapTeamProfile(record)
    return NextResponse.json(createSuccessResponse(profile), { status: 200 })
  } catch (error) {
    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}

// ─── PUT ─────────────────────────────────────────────────────────────────────

export async function PUT(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const { teamId } = await params
  const ENDPOINT = `PUT /api/team/${teamId}/profile`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const ownership = await requireTeamOwner(auth.userId, teamId)
    if (ownership instanceof NextResponse) return ownership

    const body: unknown = await request.json()
    const result = upsertTeamProfileSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          "Invalid team profile input",
          result.error.flatten()
        ),
        { status: 400 }
      )
    }

    const { sector, companySize, regulations, availableTools, trainingFocus } = result.data

    // Derive evaluation framework server-side — never trust client input for this
    const evaluationFramework = deriveEvaluationFramework({ sector, companySize, regulations })

    const record = await prisma.teamProfile.upsert({
      where: { teamId },
      create: {
        teamId,
        sector,
        companySize,
        evaluationFramework,
        regulations,
        availableTools,
        trainingFocus,
      },
      update: {
        sector,
        companySize,
        evaluationFramework,
        regulations,
        availableTools,
        trainingFocus,
      },
    })

    const profile: TeamProfile = mapTeamProfile(record)
    return NextResponse.json(
      createSuccessResponse(profile, "Team profile updated"),
      { status: 200 }
    )
  } catch (error) {
    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}

// ─── Mapper ──────────────────────────────────────────────────────────────────

function mapTeamProfile(record: {
  id: string
  teamId: string
  sector: string
  companySize: string
  evaluationFramework: string
  regulations: string[]
  availableTools: string[]
  trainingFocus: string[]
  createdAt: Date
  updatedAt: Date
}): TeamProfile {
  return {
    id: record.id,
    teamId: record.teamId,
    sector: record.sector as TeamProfile["sector"],
    companySize: record.companySize as TeamProfile["companySize"],
    evaluationFramework: record.evaluationFramework as TeamProfile["evaluationFramework"],
    regulations: record.regulations,
    availableTools: record.availableTools,
    trainingFocus: record.trainingFocus,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  }
}
