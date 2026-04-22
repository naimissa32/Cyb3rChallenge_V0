/**
 * types/team.ts
 *
 * TypeScript interfaces for the Team Plan feature.
 * Covers teams, members, invitations, assignments, results and analytics.
 */

// ---------------------------------------------------------------------------
// String union enums
// ---------------------------------------------------------------------------

export type TeamRole = 'owner' | 'member'

export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired'

export type AssignmentStatus = 'active' | 'completed' | 'expired'

export type AssignmentTargetStatus = 'pending' | 'completed' | 'expired'

export type AssignmentOutcome = 'success' | 'failed' | 'timeout'

// ---------------------------------------------------------------------------
// Core entities
// ---------------------------------------------------------------------------

export interface Team {
  id: string
  name: string
  slug: string
  ownerId: string
  description: string | null
  createdAt: string
  updatedAt: string
}

/** Enriched with user data fetched separately from Supabase Auth */
export interface TeamMember {
  id: string
  teamId: string
  userId: string
  role: TeamRole
  joinedAt: string
  // Enriched fields — optional because they require a secondary lookup
  email?: string
  displayName?: string
}

export interface TeamInvitation {
  id: string
  teamId: string
  email: string | null
  token: string
  status: InvitationStatus
  expiresAt: string
  createdAt: string
  usedBy: string | null
}

// ---------------------------------------------------------------------------
// Assignments
// ---------------------------------------------------------------------------

export interface TeamAssignment {
  id: string
  teamId: string
  scenarioId: string
  assignedBy: string
  title: string | null
  description: string | null
  dueAt: string | null
  status: AssignmentStatus
  createdAt: string
  updatedAt: string
  // Enriched from the linked scenario
  scenarioTitle?: string
  scenarioCategory?: string
  scenarioDifficulty?: string
  totalTargets?: number
  completedTargets?: number
}

export interface AssignmentTarget {
  id: string
  assignmentId: string
  userId: string
  status: AssignmentTargetStatus
  assignedAt: string
  completedAt: string | null
}

export interface AssignmentResult {
  id: string
  assignmentId: string
  userId: string
  sessionId: string | null
  score: number
  maxScore: number
  timeSec: number
  outcome: AssignmentOutcome
  // Skill dimensions (0-100 each)
  speed: number
  methodology: number
  riskAssess: number
  techDepth: number
  communication: number
  completedAt: string
  // Enriched from Supabase Auth
  userEmail?: string
  userDisplayName?: string
}

// ---------------------------------------------------------------------------
// Analytics
// ---------------------------------------------------------------------------

export interface TeamSkillAverage {
  speed: number
  methodology: number
  riskAssessment: number
  technicalDepth: number
  communication: number
}

export interface TeamAnalytics {
  teamId: string
  totalMembers: number
  totalAssignments: number
  /** Completion rate expressed as 0-100 */
  completionRate: number
  avgScore: number
  avgSkills: TeamSkillAverage
  topScorers: Array<{
    userId: string
    email?: string
    avgScore: number
    completions: number
  }>
  recentActivity: Array<{
    userId: string
    assignmentId: string
    completedAt: string
    score: number
  }>
}

// ---------------------------------------------------------------------------
// Composite / view types
// ---------------------------------------------------------------------------

/** Team with its full member list, used on the dashboard */
export interface TeamWithMembers extends Team {
  members: TeamMember[]
  memberCount: number
}

export interface TeamProfile {
  id: string
  teamId: string
  sector: "startup-saas" | "enterprise" | "healthcare" | "finance" | "government" | "education"
  companySize: "1-50" | "51-500" | "501-5000" | "5000+"
  evaluationFramework: "NIST-800-61" | "CIS-IG1" | "CIS-IG2" | "ISO-27001"
  regulations: string[]
  availableTools: string[]
  trainingFocus: string[]
  createdAt: string
  updatedAt: string
}
