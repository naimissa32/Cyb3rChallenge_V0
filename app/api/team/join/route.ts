/**
 * API Route: POST /api/team/join
 *
 * POST — Accepts a team invitation via token (any authenticated user).
 */

import { NextRequest, NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { requireAuth } from "@/lib/middleware/team-auth"
import { createClient } from "@/lib/supabase/server"
import { acceptInvitation } from "@/lib/services/invitation-service"
import { joinTeamSchema } from "@/lib/validations/team"

const ENDPOINT = "POST /api/team/join"

const KNOWN_CLIENT_ERRORS = new Set([
  "Invitation not found, already used, or expired",
  "Esta invitación fue enviada a otra dirección de email",
  "El equipo no tiene seats disponibles",
])

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = await requireAuth()
    if (auth instanceof NextResponse) return auth

    const body: unknown = await request.json()
    const result = joinTeamSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid input", result.error.flatten()),
        { status: 400 }
      )
    }

    // Fetch user email to enforce email-targeted invitation restrictions
    const supabase = await createClient()
    const userEmail = supabase
      ? (await supabase.auth.getUser()).data.user?.email ?? null
      : null

    const { teamId } = await acceptInvitation(result.data.token, auth.userId, userEmail)

    return NextResponse.json(createSuccessResponse({ teamId }), { status: 200 })
  } catch (error) {
    if (error instanceof Error && KNOWN_CLIENT_ERRORS.has(error.message)) {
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
