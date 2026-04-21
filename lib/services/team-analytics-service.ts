/**
 * Team Analytics Service
 *
 * Aggregates team performance data: scores, skill averages, completion rates.
 */

import { prisma } from "@/lib/db/client"
import type { TeamAnalytics, TeamSkillAverage } from "@/types/team"

type AssignmentResultRow = {
  id: string
  assignmentId: string
  userId: string
  score: number
  maxScore: number
  speed: number
  methodology: number
  riskAssess: number
  techDepth: number
  communication: number
  completedAt: Date
}

function mean(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((sum, v) => sum + v, 0) / values.length
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

export async function getTeamAnalytics(teamId: string): Promise<TeamAnalytics> {
  // 1. Member count
  const totalMembers = await prisma.teamMember.count({ where: { teamId } })

  // 2. All assignments for the team
  const assignments = await prisma.teamAssignment.findMany({
    where: { teamId },
    select: { id: true, status: true },
  })

  // 3. All assignment results for this team's assignments
  const results = await prisma.assignmentResult.findMany({
    where: { assignment: { teamId } },
    orderBy: { completedAt: "desc" },
  }) as AssignmentResultRow[]

  // 4. Calculations
  const totalAssignments = assignments.length

  const completedCount = assignments.filter((a) => a.status === "completed").length
  const completionRate = totalAssignments > 0
    ? round1(completedCount / totalAssignments * 100)
    : 0

  const scorePercents = results.map((r) =>
    r.maxScore > 0 ? (r.score / r.maxScore) * 100 : 0
  )
  const avgScore = round1(mean(scorePercents))

  const avgSkills: TeamSkillAverage = {
    speed: round1(mean(results.map((r) => r.speed))),
    methodology: round1(mean(results.map((r) => r.methodology))),
    riskAssessment: round1(mean(results.map((r) => r.riskAssess))),
    technicalDepth: round1(mean(results.map((r) => r.techDepth))),
    communication: round1(mean(results.map((r) => r.communication))),
  }

  // topScorers: aggregate by userId
  const scorerMap = new Map<string, { totalScore: number; completions: number }>()
  for (const r of results) {
    const pct = r.maxScore > 0 ? (r.score / r.maxScore) * 100 : 0
    const existing = scorerMap.get(r.userId)
    if (existing) {
      existing.totalScore += pct
      existing.completions += 1
    } else {
      scorerMap.set(r.userId, { totalScore: pct, completions: 1 })
    }
  }

  const topScorers = Array.from(scorerMap.entries())
    .map(([userId, { totalScore, completions }]) => ({
      userId,
      avgScore: round1(totalScore / completions),
      completions,
    }))
    .sort((a, b) => b.avgScore - a.avgScore)
    .slice(0, 5)

  // recentActivity: last 10 results (already ordered desc)
  const recentActivity = results.slice(0, 10).map((r) => ({
    userId: r.userId,
    assignmentId: r.assignmentId,
    completedAt: r.completedAt.toISOString(),
    score: r.score,
  }))

  return {
    teamId,
    totalMembers,
    totalAssignments,
    completionRate,
    avgScore,
    avgSkills,
    topScorers,
    recentActivity,
  }
}
