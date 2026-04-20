/**
 * Team Auth Middleware
 *
 * Helper functions to validate team ownership and membership
 * in API route handlers.
 */

import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { prisma } from "@/lib/db/client"
import { createErrorResponse, ApiErrorCode } from "@/types/api"

// ---------------------------------------------------------------------------
// Return types
// ---------------------------------------------------------------------------

export interface AuthResult {
  userId: string
}

export interface TeamOwnerResult {
  team: {
    id: string
    ownerId: string
    name: string
    slug: string
    description: string | null
    createdAt: Date
    updatedAt: Date
  }
}

export interface TeamMemberResult {
  team: {
    id: string
    ownerId: string
  }
}

// ---------------------------------------------------------------------------
// requireAuth
// ---------------------------------------------------------------------------

/**
 * Validates the incoming request has a valid Supabase session.
 * Returns the authenticated userId or a 401 NextResponse.
 */
export async function requireAuth(): Promise<AuthResult | NextResponse> {
  const supabase = await createClient()

  if (!supabase) {
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Auth service unavailable"),
      { status: 500 }
    )
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.UNAUTHORIZED, "Authentication required"),
      { status: 401 }
    )
  }

  return { userId: user.id }
}

// ---------------------------------------------------------------------------
// requireTeamOwner
// ---------------------------------------------------------------------------

/**
 * Validates that userId is the owner of teamId.
 * Returns the team record or a 404 NextResponse when not found / not owner.
 */
export async function requireTeamOwner(
  userId: string,
  teamId: string
): Promise<TeamOwnerResult | NextResponse> {
  const team = await prisma.team.findFirst({
    where: { id: teamId, ownerId: userId },
    select: {
      id: true,
      ownerId: true,
      name: true,
      slug: true,
      description: true,
      createdAt: true,
      updatedAt: true,
    },
  })

  if (!team) {
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.NOT_FOUND, "Team not found or you are not the owner"),
      { status: 404 }
    )
  }

  return { team }
}

// ---------------------------------------------------------------------------
// requireTeamMember
// ---------------------------------------------------------------------------

/**
 * Validates that userId is a member (any role, including owner) of teamId.
 * Returns the team record or a 403 NextResponse when not a member.
 */
export async function requireTeamMember(
  userId: string,
  teamId: string
): Promise<TeamMemberResult | NextResponse> {
  // First check if the user is the owner — owners are always members
  const teamAsOwner = await prisma.team.findFirst({
    where: { id: teamId, ownerId: userId },
    select: { id: true, ownerId: true },
  })

  if (teamAsOwner) {
    return { team: teamAsOwner }
  }

  // Then check explicit TeamMember record
  const membership = await prisma.teamMember.findFirst({
    where: { teamId, userId },
    select: { teamId: true },
  })

  if (!membership) {
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.FORBIDDEN, "You are not a member of this team"),
      { status: 403 }
    )
  }

  // Return minimal team shape required by callers
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { id: true, ownerId: true },
  })

  if (!team) {
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.NOT_FOUND, "Team not found"),
      { status: 404 }
    )
  }

  return { team }
}

// ---------------------------------------------------------------------------
// requireTeamTier
// ---------------------------------------------------------------------------

/**
 * Checks whether userId holds an active team-tier subscription.
 * Returns true if the user's subscription tier is "team", false otherwise.
 */
export async function requireTeamTier(userId: string): Promise<boolean> {
  const subscription = await prisma.userSubscription.findFirst({
    where: { userId },
    select: { tier: true },
  })

  return subscription?.tier === "team"
}
