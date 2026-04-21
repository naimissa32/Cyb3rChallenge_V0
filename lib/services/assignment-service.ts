/**
 * Assignment Service
 *
 * Handles challenge assignments within teams: create, list, get results.
 */

import { prisma } from "@/lib/db/client"
import type { CreateAssignmentInput, AssignmentListQuery } from "@/lib/validations/team"
import type {
  TeamAssignment,
  AssignmentTarget,
  AssignmentResult,
  AssignmentStatus,
  AssignmentTargetStatus,
  AssignmentOutcome,
} from "@/types/team"

// ---------------------------------------------------------------------------
// Internal mapper types — narrow Prisma shapes explicitly, no `any`
// ---------------------------------------------------------------------------

type PrismaAssignment = {
  id: string
  teamId: string
  scenarioId: string
  assignedBy: string
  title: string | null
  description: string | null
  dueAt: Date | null
  status: string
  createdAt: Date
  updatedAt: Date
  scenario?: {
    title: string
    category: string
    difficulty: string
  }
  targets?: PrismaTarget[]
}

type PrismaTarget = {
  id: string
  assignmentId: string
  userId: string
  status: string
  assignedAt: Date
  completedAt: Date | null
}

type PrismaResult = {
  id: string
  assignmentId: string
  userId: string
  sessionId: string | null
  score: number
  maxScore: number
  timeSec: number
  outcome: string
  speed: number
  methodology: number
  riskAssess: number
  techDepth: number
  communication: number
  completedAt: Date
}

// ---------------------------------------------------------------------------
// Internal mappers
// ---------------------------------------------------------------------------

function mapAssignment(record: PrismaAssignment): TeamAssignment {
  return {
    id: record.id,
    teamId: record.teamId,
    scenarioId: record.scenarioId,
    assignedBy: record.assignedBy,
    title: record.title,
    description: record.description,
    dueAt: record.dueAt ? record.dueAt.toISOString() : null,
    status: record.status as AssignmentStatus,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    scenarioTitle: record.scenario?.title,
    scenarioCategory: record.scenario?.category,
    scenarioDifficulty: record.scenario?.difficulty,
    totalTargets: record.targets ? record.targets.length : undefined,
    completedTargets: record.targets
      ? record.targets.filter((t) => t.status === "completed").length
      : undefined,
  }
}

function mapTarget(record: PrismaTarget): AssignmentTarget {
  return {
    id: record.id,
    assignmentId: record.assignmentId,
    userId: record.userId,
    status: record.status as AssignmentTargetStatus,
    assignedAt: record.assignedAt.toISOString(),
    completedAt: record.completedAt ? record.completedAt.toISOString() : null,
  }
}

function mapResult(record: PrismaResult): AssignmentResult {
  return {
    id: record.id,
    assignmentId: record.assignmentId,
    userId: record.userId,
    sessionId: record.sessionId,
    score: record.score,
    maxScore: record.maxScore,
    timeSec: record.timeSec,
    outcome: record.outcome as AssignmentOutcome,
    speed: record.speed,
    methodology: record.methodology,
    riskAssess: record.riskAssess,
    techDepth: record.techDepth,
    communication: record.communication,
    completedAt: record.completedAt.toISOString(),
  }
}

// ---------------------------------------------------------------------------
// createAssignment
// ---------------------------------------------------------------------------

/**
 * Creates a new TeamAssignment and bulk-inserts one AssignmentTarget per memberId.
 * Throws if the referenced scenario does not exist.
 */
export async function createAssignment(
  teamId: string,
  assignedBy: string,
  input: CreateAssignmentInput
): Promise<TeamAssignment> {
  const scenario = await prisma.simulationScenario.findUnique({
    where: { id: input.scenarioId },
    select: { id: true, title: true, category: true, difficulty: true },
  })

  if (!scenario) {
    throw new Error(`Scenario not found: ${input.scenarioId}`)
  }

  // Validate all memberIds belong to this team before creating anything
  const validMembers = await prisma.teamMember.findMany({
    where: { teamId, userId: { in: input.memberIds } },
    select: { userId: true },
  })
  const validIds = new Set(validMembers.map((m) => m.userId))
  const invalidIds = input.memberIds.filter((id) => !validIds.has(id))
  if (invalidIds.length > 0) {
    throw new Error(`Users not in team: ${invalidIds.join(", ")}`)
  }

  const assignment = await prisma.teamAssignment.create({
    data: {
      teamId,
      scenarioId: input.scenarioId,
      assignedBy,
      title: input.title ?? null,
      description: input.description ?? null,
      dueAt: input.dueAt ? new Date(input.dueAt) : null,
      status: "active",
    },
  })

  await prisma.assignmentTarget.createMany({
    data: input.memberIds.map((userId) => ({
      assignmentId: assignment.id,
      userId,
      status: "pending",
    })),
    skipDuplicates: true,
  })

  const targets = await prisma.assignmentTarget.findMany({
    where: { assignmentId: assignment.id },
  })

  return mapAssignment({
    ...assignment,
    scenario: {
      title: scenario.title,
      category: scenario.category,
      difficulty: scenario.difficulty,
    },
    targets,
  })
}

// ---------------------------------------------------------------------------
// listAssignments
// ---------------------------------------------------------------------------

/**
 * Returns a paginated list of assignments for a team.
 * Supports optional status filter and cursor-based pagination.
 */
export async function listAssignments(
  teamId: string,
  query: AssignmentListQuery
): Promise<{ assignments: TeamAssignment[]; nextCursor: string | null; total: number }> {
  const { status, limit, cursor } = query
  const take = limit + 1

  const [rows, total] = await Promise.all([
    prisma.teamAssignment.findMany({
      where: {
        teamId,
        ...(status ? { status } : {}),
      },
      take,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { createdAt: "desc" },
      include: {
        scenario: {
          select: { title: true, category: true, difficulty: true },
        },
        targets: true,
      },
    }),
    prisma.teamAssignment.count({
      where: {
        teamId,
        ...(status ? { status } : {}),
      },
    }),
  ])

  let nextCursor: string | null = null
  if (rows.length > limit) {
    const last = rows[limit - 1]
    nextCursor = last.id
    rows.splice(limit)
  }

  return {
    assignments: rows.map((row) =>
      mapAssignment({
        ...row,
        scenario: {
          title: row.scenario.title,
          category: row.scenario.category,
          difficulty: row.scenario.difficulty,
        },
        targets: row.targets,
      })
    ),
    nextCursor,
    total,
  }
}

// ---------------------------------------------------------------------------
// getAssignment
// ---------------------------------------------------------------------------

/**
 * Returns the full assignment detail including results and targets.
 * Returns null if the assignment does not belong to the given team.
 */
export async function getAssignment(
  assignmentId: string,
  teamId: string
): Promise<{
  assignment: TeamAssignment
  results: AssignmentResult[]
  targets: AssignmentTarget[]
} | null> {
  const row = await prisma.teamAssignment.findFirst({
    where: { id: assignmentId, teamId },
    include: {
      scenario: {
        select: { title: true, category: true, difficulty: true },
      },
      targets: true,
      results: true,
    },
  })

  if (!row) return null

  return {
    assignment: mapAssignment({
      ...row,
      scenario: {
        title: row.scenario.title,
        category: row.scenario.category,
        difficulty: row.scenario.difficulty,
      },
      targets: row.targets,
    }),
    targets: row.targets.map(mapTarget),
    results: row.results.map(mapResult),
  }
}

// ---------------------------------------------------------------------------
// saveAssignmentResult
// ---------------------------------------------------------------------------

/**
 * Upserts a result for a user on a given assignment,
 * marks their target as completed, and checks if all targets are done
 * to transition the assignment status to "completed".
 */
export async function saveAssignmentResult(
  assignmentId: string,
  userId: string,
  result: {
    score: number
    maxScore: number
    timeSec: number
    outcome: string
    speed: number
    methodology: number
    riskAssess: number
    techDepth: number
    communication: number
    sessionId?: string
  }
): Promise<void> {
  const now = new Date()

  await prisma.$transaction(async (tx) => {
    await tx.assignmentResult.upsert({
      where: { assignmentId_userId: { assignmentId, userId } },
      create: {
        assignmentId,
        userId,
        sessionId: result.sessionId ?? null,
        score: result.score,
        maxScore: result.maxScore,
        timeSec: result.timeSec,
        outcome: result.outcome,
        speed: result.speed,
        methodology: result.methodology,
        riskAssess: result.riskAssess,
        techDepth: result.techDepth,
        communication: result.communication,
        completedAt: now,
      },
      update: {
        sessionId: result.sessionId ?? null,
        score: result.score,
        maxScore: result.maxScore,
        timeSec: result.timeSec,
        outcome: result.outcome,
        speed: result.speed,
        methodology: result.methodology,
        riskAssess: result.riskAssess,
        techDepth: result.techDepth,
        communication: result.communication,
        completedAt: now,
      },
    })

    await tx.assignmentTarget.updateMany({
      where: { assignmentId, userId },
      data: { status: "completed", completedAt: now },
    })

    const [totalTargets, completedTargets] = await Promise.all([
      tx.assignmentTarget.count({ where: { assignmentId } }),
      tx.assignmentTarget.count({ where: { assignmentId, status: "completed" } }),
    ])

    if (totalTargets > 0 && completedTargets === totalTargets) {
      await tx.teamAssignment.update({
        where: { id: assignmentId, status: { not: "completed" } },
        data: { status: "completed" },
      })
    }
  })
}

// ---------------------------------------------------------------------------
// listPendingForUser
// ---------------------------------------------------------------------------

/**
 * Returns all pending assignments for a user across all teams,
 * excluding expired assignments.
 */
export async function listPendingForUser(userId: string): Promise<TeamAssignment[]> {
  const now = new Date()

  const targets = await prisma.assignmentTarget.findMany({
    where: { userId, status: "pending" },
    include: {
      assignment: {
        include: {
          scenario: {
            select: { title: true, category: true, difficulty: true },
          },
          targets: true,
        },
      },
    },
  })

  const activeTargets = targets.filter((t) => {
    const dueAt = t.assignment.dueAt
    return dueAt === null || dueAt > now
  })

  return activeTargets.map((t) =>
    mapAssignment({
      ...t.assignment,
      scenario: {
        title: t.assignment.scenario.title,
        category: t.assignment.scenario.category,
        difficulty: t.assignment.scenario.difficulty,
      },
      targets: t.assignment.targets,
    })
  )
}
