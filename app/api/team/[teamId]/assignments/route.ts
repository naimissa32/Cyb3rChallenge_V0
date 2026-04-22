/**
 * API Route: GET /api/team/[teamId]/assignments
 *            POST /api/team/[teamId]/assignments
 *
 * GET  — Lists assignments for the team (member access).
 * POST — Creates a new assignment (owner only). Supports two modes:
 *
 *   Mode A — "existing": body contains `scenarioId` (CUID of an already-generated scenario).
 *            Used by the debrief-to-assign flow.
 *
 *   Mode B — "generate": body contains `topic + difficulty` instead of `scenarioId`.
 *            Reads the team's TeamProfile to derive the evaluation framework, checks
 *            the content-hash cache (same topic+difficulty+framework+team = same scenario
 *            for all members), generates via LLM on cache miss, persists to DB, then
 *            creates the assignment.
 *
 * Mode is detected by the presence/absence of `scenarioId` in the request body.
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth, requireTeamMember, requireTeamOwner } from "@/lib/middleware/team-auth"
import { createAssignment, listAssignments } from "@/lib/services/assignment-service"
import {
  createAssignmentSchema,
  generateAssignmentSchema,
  assignmentListQuerySchema,
} from "@/lib/validations/team"
import { prisma } from "@/lib/db/client"
import { performResearch } from "@/lib/research/research-agent"
import { generateScenario, computeContentHash } from "@/lib/simulation/scenario-generator"
import type { EvaluationFramework } from "@/lib/simulation/rubric-engine"
import type { ScenarioGenerationInput } from "@/types/simulation"

type RouteParams = { params: Promise<{ teamId: string }> }

// ─── GET ──────────────────────────────────────────────────────────────────────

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

// ─── POST ─────────────────────────────────────────────────────────────────────

export async function POST(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const { teamId } = await params
  const ENDPOINT = `POST /api/team/${teamId}/assignments`

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const ownership = await requireTeamOwner(auth.userId, teamId)
    if (ownership instanceof NextResponse) return ownership

    const body: unknown = await request.json()

    // Detect mode: "existing" (has scenarioId) vs "generate" (has topic)
    const hasScenarioId =
      typeof body === "object" && body !== null && "scenarioId" in body

    // ── Mode A: existing scenario ─────────────────────────────────────────────
    if (hasScenarioId) {
      const result = createAssignmentSchema.safeParse(body)
      if (!result.success) {
        return NextResponse.json(
          createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid input", result.error.flatten()),
          { status: 400 }
        )
      }

      const assignment = await createAssignment(teamId, auth.userId, result.data)
      return NextResponse.json(createSuccessResponse(assignment), { status: 201 })
    }

    // ── Mode B: generate from topic ───────────────────────────────────────────
    const result = generateAssignmentSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid input", result.error.flatten()),
        { status: 400 }
      )
    }

    const { topic, difficulty, role, memberIds, title, description, dueAt } = result.data

    // Team must have a configured profile to derive the evaluation framework
    const teamProfile = await prisma.teamProfile.findUnique({
      where: { teamId },
      select: {
        id: true,
        sector: true,
        companySize: true,
        evaluationFramework: true,
        regulations: true,
      },
    })

    if (!teamProfile) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          "This team has no profile configured. Set up the team profile first via PUT /api/team/" + teamId + "/profile before generating assignments."
        ),
        { status: 422 }
      )
    }

    const framework = teamProfile.evaluationFramework as EvaluationFramework

    // Check content-hash cache — same topic+difficulty+framework+team → reuse scenario
    const contentHash = computeContentHash(topic, difficulty, framework, teamProfile.id)
    let scenarioDbId: string

    const cached = await prisma.simulationScenario.findUnique({
      where: { contentHash },
      select: { id: true },
    })

    if (cached) {
      scenarioDbId = cached.id
    } else {
      // Cache miss — generate via LLM pipeline
      const research = await performResearch({
        topic,
        keywords: [topic, teamProfile.sector, "incident response"],
        focus: "all",
      })

      if (!research.validated) {
        return NextResponse.json(
          createErrorResponse(
            ApiErrorCode.INTERNAL_ERROR,
            "Could not gather enough threat intelligence for this topic. Try a more specific topic."
          ),
          { status: 422 }
        )
      }

      const input: ScenarioGenerationInput = {
        topic,
        difficulty,
        role,
        sector: teamProfile.sector,
      }

      const generated = await generateScenario(input, research, {
        framework,
        sector: teamProfile.sector,
        companySize: teamProfile.companySize,
        regulations: teamProfile.regulations,
        teamProfileId: teamProfile.id,
      })

      if (!generated.success || !generated.scenario) {
        return NextResponse.json(
          createErrorResponse(
            ApiErrorCode.INTERNAL_ERROR,
            generated.error ?? "Scenario generation failed"
          ),
          { status: 500 }
        )
      }

      // Persist scenario eagerly so all team members can play the same one
      const scenario = generated.scenario
      const newScenario = await prisma.simulationScenario.create({
        data: {
          slug: scenario.id,
          title: scenario.title,
          subtitle: scenario.subtitle ?? "",
          narrative: scenario.narrative,
          difficulty: scenario.difficulty,
          category: scenario.category,
          role: role ?? null,
          sector: teamProfile.sector,
          data: JSON.stringify(scenario),
          creatorId: auth.userId,
          contentHash,
        },
      })
      scenarioDbId = newScenario.id

      // Persist rubric async (non-blocking)
      if (generated.rubric) {
        const rubric = generated.rubric
        prisma.scenarioRubric
          .upsert({
            where: { scenarioId: scenarioDbId },
            create: {
              scenarioId: scenarioDbId,
              framework: rubric.framework,
              frameworkVersion: rubric.frameworkVersion,
              rubricData: JSON.stringify(rubric),
              source: rubric.source,
            },
            update: {
              rubricData: JSON.stringify(rubric),
              source: rubric.source,
            },
          })
          .catch((err: unknown) => {
            console.error(`[${ENDPOINT}] Failed to persist rubric (non-critical)`, err)
          })
      }
    }

    const assignment = await createAssignment(teamId, auth.userId, {
      scenarioId: scenarioDbId,
      memberIds,
      title,
      description,
      dueAt,
    })

    return NextResponse.json(
      createSuccessResponse(assignment, cached ? "Assignment created (cached scenario)" : "Assignment created with new scenario"),
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Scenario not found")) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.NOT_FOUND, error.message),
        { status: 404 }
      )
    }
    if (error instanceof Error && error.message.startsWith("Users not in team")) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, error.message),
        { status: 400 }
      )
    }

    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
