/**
 * Team Service
 *
 * Business logic for team CRUD, seat validation, and member management.
 */

import { prisma } from "@/lib/db/client"
import type { CreateTeamInput, UpdateTeamInput } from "@/lib/validations/team"
import type { Team, TeamWithMembers, TeamMember } from "@/types/team"

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Generates a URL-safe slug from a team name.
 * Converts to lowercase, replaces spaces with hyphens, strips non-alphanumeric chars.
 */
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

/**
 * Maps a Prisma Team record to the public Team interface.
 * Dates are serialised to ISO strings to match the type definition.
 */
function mapTeam(record: {
  id: string
  name: string
  slug: string
  ownerId: string
  description: string | null
  createdAt: Date
  updatedAt: Date
}): Team {
  return {
    id: record.id,
    name: record.name,
    slug: record.slug,
    ownerId: record.ownerId,
    description: record.description,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  }
}

/**
 * Maps a Prisma TeamMember record to the public TeamMember interface.
 */
function mapMember(record: {
  id: string
  teamId: string
  userId: string
  role: string
  joinedAt: Date
}): TeamMember {
  return {
    id: record.id,
    teamId: record.teamId,
    userId: record.userId,
    role: record.role as TeamMember["role"],
    joinedAt: record.joinedAt.toISOString(),
  }
}

// ---------------------------------------------------------------------------
// createTeam
// ---------------------------------------------------------------------------

/**
 * Creates a new team owned by userId.
 * Also inserts the owner as a TeamMember with role "owner".
 * Throws if the user already owns a team (unique constraint on ownerId).
 */
export async function createTeam(
  userId: string,
  input: CreateTeamInput
): Promise<Team> {
  const slug = generateSlug(input.name)

  // Use a transaction so both records are created atomically
  const team = await prisma.$transaction(async (tx) => {
    const created = await tx.team.create({
      data: {
        name: input.name,
        slug,
        ownerId: userId,
        description: input.description ?? null,
      },
    })

    await tx.teamMember.create({
      data: {
        teamId: created.id,
        userId,
        role: "owner",
      },
    })

    return created
  })

  return mapTeam(team)
}

// ---------------------------------------------------------------------------
// getTeamByOwner
// ---------------------------------------------------------------------------

/**
 * Returns the team owned by userId, including its full member list.
 * Returns null if the user does not own a team.
 */
export async function getTeamByOwner(userId: string): Promise<TeamWithMembers | null> {
  const team = await prisma.team.findFirst({
    where: { ownerId: userId },
    include: {
      members: true,
    },
  })

  if (!team) return null

  const members = team.members.map(mapMember)

  return {
    ...mapTeam(team),
    members,
    memberCount: members.length,
  }
}

// ---------------------------------------------------------------------------
// getTeamByMembership
// ---------------------------------------------------------------------------

/**
 * Returns the team that userId belongs to (any role).
 * First queries TeamMember, then falls back to getTeamByOwner.
 * Returns null if the user is not part of any team.
 */
export async function getTeamByMembership(userId: string): Promise<TeamWithMembers | null> {
  const membership = await prisma.teamMember.findFirst({
    where: { userId },
    include: {
      team: {
        include: { members: true },
      },
    },
  })

  if (membership) {
    const { team } = membership
    const members = team.members.map(mapMember)
    return {
      ...mapTeam(team),
      members,
      memberCount: members.length,
    }
  }

  // Fallback: check ownership (owner row may exist without a TeamMember row in edge cases)
  return getTeamByOwner(userId)
}

// ---------------------------------------------------------------------------
// updateTeam
// ---------------------------------------------------------------------------

/**
 * Updates the team's name and/or description.
 * Regenerates the slug when the name changes.
 */
export async function updateTeam(teamId: string, input: UpdateTeamInput): Promise<Team> {
  const data: {
    name?: string
    slug?: string
    description?: string | null
  } = {}

  if (input.name !== undefined) {
    data.name = input.name
    data.slug = generateSlug(input.name)
  }

  if (input.description !== undefined) {
    data.description = input.description
  }

  const updated = await prisma.team.update({
    where: { id: teamId },
    data,
  })

  return mapTeam(updated)
}

// ---------------------------------------------------------------------------
// removeMember
// ---------------------------------------------------------------------------

/**
 * Removes a member from the team.
 * Throws if attempting to remove the team owner.
 */
export async function removeMember(teamId: string, memberId: string): Promise<void> {
  const member = await prisma.teamMember.findFirst({
    where: { id: memberId, teamId },
    select: { id: true, role: true, userId: true },
  })

  if (!member) {
    throw new Error("Member not found in this team")
  }

  if (member.role === "owner") {
    throw new Error("Cannot remove the team owner")
  }

  // Atomically remove the member and expire their pending assignment targets
  // to prevent access to team data after removal.
  await prisma.$transaction([
    prisma.assignmentTarget.updateMany({
      where: {
        userId: member.userId,
        status: "pending",
        assignment: { teamId },
      },
      data: { status: "expired" },
    }),
    prisma.teamMember.delete({ where: { id: memberId } }),
  ])
}

// ---------------------------------------------------------------------------
// getAvailableSeats
// ---------------------------------------------------------------------------

/**
 * Returns the number of seats still available for the team owner.
 * Available seats = teamSeats (from subscription) - current member count.
 */
export async function getAvailableSeats(userId: string): Promise<number> {
  const subscription = await prisma.userSubscription.findFirst({
    where: { userId },
    select: { teamSeats: true },
  })

  const teamSeats = subscription?.teamSeats ?? 0

  const team = await prisma.team.findFirst({
    where: { ownerId: userId },
    select: {
      _count: {
        select: { members: true },
      },
    },
  })

  const memberCount = team?._count.members ?? 0

  return Math.max(0, teamSeats - memberCount)
}
