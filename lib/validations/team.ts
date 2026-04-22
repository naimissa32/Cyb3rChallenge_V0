/**
 * lib/validations/team.ts
 *
 * Zod schemas for all Team Plan API endpoints.
 * Each schema exports both the schema object and its inferred TypeScript type.
 * Use `.safeParse()` — never `.parse()` — to handle errors gracefully.
 */

import { z } from 'zod'

// ---------------------------------------------------------------------------
// Team CRUD
// ---------------------------------------------------------------------------

/**
 * Payload for creating a new team.
 * The slug is auto-generated server-side from the name — not accepted from the client.
 */
export const createTeamSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(64).trim(),
  description: z.string().max(256).trim().optional(),
})

export type CreateTeamInput = z.infer<typeof createTeamSchema>

/** Payload for updating team metadata. All fields are optional. */
export const updateTeamSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(64).trim().optional(),
  description: z.string().max(256).trim().nullable().optional(),
})

export type UpdateTeamInput = z.infer<typeof updateTeamSchema>

// ---------------------------------------------------------------------------
// Invitations
// ---------------------------------------------------------------------------

/**
 * Payload for creating a team invitation.
 * `email` is optional — omitting it produces a link-only invite.
 * `expiresInHours` ranges from 1 h to 7 d (168 h), defaulting to 72 h (3 d).
 */
export const createInvitationSchema = z.object({
  email: z.string().email('Must be a valid email address').trim().optional(),
  expiresInHours: z.number().int().min(1).max(168).default(72),
})

export type CreateInvitationInput = z.infer<typeof createInvitationSchema>

/** Payload for joining a team via an invitation token. */
export const joinTeamSchema = z.object({
  token: z.string().min(16, 'Token too short').max(128, 'Token too long'),
})

export type JoinTeamInput = z.infer<typeof joinTeamSchema>

// ---------------------------------------------------------------------------
// Assignments
// ---------------------------------------------------------------------------

/**
 * Payload for creating a new assignment.
 * `memberIds` must contain at least one user and at most 100.
 * `dueAt` must be a full ISO 8601 datetime with timezone offset.
 */
export const createAssignmentSchema = z.object({
  scenarioId: z.string().cuid('scenarioId must be a valid CUID'),
  memberIds: z
    .array(z.string().cuid('Each memberId must be a valid CUID'))
    .min(1, 'At least one member must be assigned')
    .max(100, 'Cannot assign to more than 100 members at once'),
  title: z.string().max(128).trim().optional(),
  description: z.string().max(512).trim().optional(),
  dueAt: z.string().datetime({ offset: true, message: 'dueAt must be an ISO 8601 datetime with timezone' }).optional(),
})

export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>

/**
 * Query params for listing assignments.
 * Uses `z.coerce.number()` so string query params from the URL are coerced automatically.
 */
export const assignmentListQuerySchema = z.object({
  status: z.enum(['active', 'completed', 'expired']).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().optional(),
})

export type AssignmentListQuery = z.infer<typeof assignmentListQuerySchema>

// ---------------------------------------------------------------------------
// Team Profile
// ---------------------------------------------------------------------------

const VALID_SECTORS = ["startup-saas", "enterprise", "healthcare", "finance", "government", "education"] as const
const VALID_COMPANY_SIZES = ["1-50", "51-500", "501-5000", "5000+"] as const
const VALID_REGULATIONS = ["hipaa", "pci-dss", "sox", "gdpr", "none"] as const

/**
 * Payload for creating or updating a TeamProfile.
 * evaluationFramework is derived server-side from sector + regulations — not accepted from client.
 */
export const upsertTeamProfileSchema = z.object({
  sector: z.enum(VALID_SECTORS),
  companySize: z.enum(VALID_COMPANY_SIZES),
  regulations: z.array(z.enum(VALID_REGULATIONS)).default([]),
  availableTools: z.array(z.string().max(50).trim()).max(20).default([]),
  trainingFocus: z.array(z.string().max(50).trim()).max(10).default([]),
})

export type UpsertTeamProfileInput = z.infer<typeof upsertTeamProfileSchema>

// ---------------------------------------------------------------------------
// Generate + Assign (assignment from topic — no pre-existing scenarioId)
// ---------------------------------------------------------------------------

/**
 * Payload for creating an assignment that triggers LLM scenario generation.
 * The team must have a TeamProfile configured before using this endpoint.
 */
export const generateAssignmentSchema = z.object({
  topic: z.string().min(3).max(500).trim(),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  role: z.enum(["ciso", "security-engineer", "soc-analyst", "student"]).optional(),
  memberIds: z
    .array(z.string().cuid("Each memberId must be a valid CUID"))
    .min(1, "At least one member must be assigned")
    .max(100, "Cannot assign to more than 100 members at once"),
  title: z.string().max(128).trim().optional(),
  description: z.string().max(512).trim().optional(),
  dueAt: z
    .string()
    .datetime({ offset: true, message: "dueAt must be an ISO 8601 datetime with timezone" })
    .optional(),
})

export type GenerateAssignmentInput = z.infer<typeof generateAssignmentSchema>
