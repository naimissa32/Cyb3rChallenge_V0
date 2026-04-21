/**
 * API Route: GET /api/assignments
 *
 * GET — Returns all pending assignments for the authenticated user
 *       across all teams (no team-level check required).
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth } from "@/lib/middleware/team-auth"
import { listPendingForUser } from "@/lib/services/assignment-service"

export async function GET(_request: NextRequest): Promise<NextResponse> {
  const ENDPOINT = "GET /api/assignments"

  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const assignments = await listPendingForUser(auth.userId)

    return NextResponse.json(createSuccessResponse(assignments), { status: 200 })
  } catch (error) {
    console.error(`[${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
