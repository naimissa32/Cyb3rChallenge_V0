/**
 * Invitation Service
 *
 * Handles team invitations: create, accept, revoke, expire.
 */

import crypto from "crypto"
import { prisma } from "@/lib/db/client"
import type { CreateInvitationInput } from "@/lib/validations/team"
import type { TeamInvitation } from "@/types/team"

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Maps a Prisma TeamInvitation record to the public TeamInvitation interface.
 */
function mapInvitation(record: {
  id: string
  teamId: string
  email: string | null
  token: string
  status: string
  expiresAt: Date
  createdAt: Date
  usedBy: string | null
}): TeamInvitation {
  return {
    id: record.id,
    teamId: record.teamId,
    email: record.email,
    token: record.token,
    status: record.status as TeamInvitation["status"],
    expiresAt: record.expiresAt.toISOString(),
    createdAt: record.createdAt.toISOString(),
    usedBy: record.usedBy,
  }
}

// ---------------------------------------------------------------------------
// createInvitation
// ---------------------------------------------------------------------------

/**
 * Creates a new pending invitation for a team.
 * Generates a cryptographically secure token and sets an expiry date.
 */
export async function createInvitation(
  teamId: string,
  input: CreateInvitationInput
): Promise<TeamInvitation> {
  const token = crypto.randomBytes(32).toString("hex")

  const now = new Date()
  const expiresAt = new Date(now.getTime() + input.expiresInHours * 60 * 60 * 1000)

  const invitation = await prisma.teamInvitation.create({
    data: {
      teamId,
      email: input.email ?? null,
      token,
      status: "pending",
      expiresAt,
    },
  })

  return mapInvitation(invitation)
}

// ---------------------------------------------------------------------------
// acceptInvitation
// ---------------------------------------------------------------------------

/**
 * Accepts a pending, non-expired invitation.
 * Creates a TeamMember record and marks the invitation as accepted.
 * Throws if the token is invalid, expired, or already used.
 */
export async function acceptInvitation(
  token: string,
  userId: string
): Promise<{ teamId: string }> {
  const now = new Date()

  const invitation = await prisma.teamInvitation.findFirst({
    where: {
      token,
      status: "pending",
      expiresAt: { gt: now },
    },
    select: {
      id: true,
      teamId: true,
    },
  })

  if (!invitation) {
    throw new Error("Invitation not found, already used, or expired")
  }

  // Wrap both writes in a transaction for atomicity
  await prisma.$transaction(async (tx) => {
    // Upsert avoids a duplicate error if the user accepts twice
    await tx.teamMember.upsert({
      where: {
        teamId_userId: {
          teamId: invitation.teamId,
          userId,
        },
      },
      create: {
        teamId: invitation.teamId,
        userId,
        role: "member",
      },
      update: {},
    })

    await tx.teamInvitation.update({
      where: { id: invitation.id },
      data: {
        status: "accepted",
        usedBy: userId,
      },
    })
  })

  return { teamId: invitation.teamId }
}

// ---------------------------------------------------------------------------
// revokeInvitation
// ---------------------------------------------------------------------------

/**
 * Revokes a pending invitation that belongs to teamId.
 * Throws if the invitation is not found or does not belong to the team.
 */
export async function revokeInvitation(
  invitationId: string,
  teamId: string
): Promise<void> {
  const invitation = await prisma.teamInvitation.findFirst({
    where: { id: invitationId, teamId },
    select: { id: true, status: true },
  })

  if (!invitation) {
    throw new Error("Invitation not found in this team")
  }

  await prisma.teamInvitation.update({
    where: { id: invitationId },
    data: { status: "revoked" },
  })
}

// ---------------------------------------------------------------------------
// listInvitations
// ---------------------------------------------------------------------------

/**
 * Returns all pending invitations for a team, ordered by creation date descending.
 */
export async function listInvitations(teamId: string): Promise<TeamInvitation[]> {
  const invitations = await prisma.teamInvitation.findMany({
    where: { teamId, status: "pending" },
    orderBy: { createdAt: "desc" },
  })

  return invitations.map(mapInvitation)
}

// ---------------------------------------------------------------------------
// expireOldInvitations
// ---------------------------------------------------------------------------

/**
 * Marks all pending invitations whose expiry date has passed as "expired".
 * Returns the number of records updated.
 * Intended to be called from a scheduled job or maintenance route.
 */
export async function expireOldInvitations(): Promise<number> {
  const now = new Date()

  const result = await prisma.teamInvitation.updateMany({
    where: {
      status: "pending",
      expiresAt: { lt: now },
    },
    data: { status: "expired" },
  })

  return result.count
}
