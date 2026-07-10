/**
 * Invitation Service
 *
 * Handles team invitations: create, accept, revoke, expire.
 */

import crypto from "crypto"
import { prisma } from "@/lib/db/client"
import { getAvailableSeats } from "@/lib/services/team-service"
import type { CreateInvitationInput } from "@/lib/validations/team"
import type { TeamInvitation } from "@/types/team"

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

type InvitationRecord = {
  id: string
  teamId: string
  email: string | null
  token: string
  status: string
  expiresAt: Date
  createdAt: Date
  usedBy: string | null
}

/**
 * Maps a Prisma record to TeamInvitation including the token.
 * Only use this for the creation response — not for list endpoints.
 */
function mapInvitation(record: InvitationRecord): TeamInvitation {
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

/**
 * Maps a Prisma record to a safe TeamInvitation view that omits the token.
 * Use this for list endpoints to avoid exposing secret tokens unnecessarily.
 */
function mapInvitationPublic(record: InvitationRecord): Omit<TeamInvitation, "token"> {
  return {
    id: record.id,
    teamId: record.teamId,
    email: record.email,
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
  userId: string,
  userEmail: string | null = null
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
      email: true,
    },
  })

  if (!invitation) {
    throw new Error("Invitation not found, already used, or expired")
  }

  // If this is an email-targeted invitation, ensure only the intended recipient can accept it
  if (invitation.email !== null) {
    if (!userEmail || userEmail.toLowerCase() !== invitation.email.toLowerCase()) {
      throw new Error("This invitation was sent to a different email address")
    }
  }

  // Validate seat limit before joining
  const team = await prisma.team.findUnique({
    where: { id: invitation.teamId },
    select: { ownerId: true },
  })

  if (team) {
    // Only enforce limit if user isn't already a member (idempotent re-accept)
    const existingMember = await prisma.teamMember.findFirst({
      where: { teamId: invitation.teamId, userId },
      select: { id: true },
    })

    if (!existingMember) {
      const availableSeats = await getAvailableSeats(team.ownerId)
      if (availableSeats <= 0) {
        throw new Error("El equipo no tiene seats disponibles")
      }
    }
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

  if (invitation.status !== "pending") {
    throw new Error("Only pending invitations can be revoked")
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
export async function listInvitations(teamId: string): Promise<Omit<TeamInvitation, "token">[]> {
  const invitations = await prisma.teamInvitation.findMany({
    where: { teamId, status: "pending" },
    orderBy: { createdAt: "desc" },
  })

  // Use mapInvitationPublic to avoid exposing tokens in list responses.
  // Tokens are only returned once — at creation time — so the owner can build the link.
  return invitations.map(mapInvitationPublic)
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
