/**
 * Zod validation schemas for Simulation Persistence API
 */

import { z } from "zod"

// ─── Save Session ────────────────────────────────────────────────────────────

const skillProfileSchema = z.object({
  speed: z.number().int().min(0).max(100),
  methodology: z.number().int().min(0).max(100),
  riskAssessment: z.number().int().min(0).max(100),
  technicalDepth: z.number().int().min(0).max(100),
  communication: z.number().int().min(0).max(100),
})

const actionIdSchema = z.enum([
  "assess-alert",
  "collect-evidence",
  "analyze-indicators",
  "map-attack",
  "assess-impact",
  "contain-primary",
  "contain-secondary",
  "eradicate-root",
  "verify-recover",
  "document-findings",
  "status",
])

const decisionQualitySchema = z.enum(["optimal", "acceptable", "premature"])

const trapArchetypeSchema = z.enum(["T1", "T2", "T3", "T4", "T5", "T6"]).nullable()

const decisionTimeCategorySchema = z.enum(["immediate", "deliberate", "hesitant"])

const stageIdSchema = z.enum(["alert", "investigation", "discovery", "containment", "debrief"])

const actionExecutionLogSchema = z.object({
  actionId: actionIdSchema,
  executedAtSeconds: z.number().min(0),
  responseTimeMs: z.number().min(0),
  quality: decisionQualitySchema,
  wasPremature: z.boolean(),
  penaltyApplied: z.number(),
  availableAlternatives: z.array(actionIdSchema),
  executedViaTerminal: z.boolean().default(false),
  // Telemetry enrichment fields (optional — populated from challengeDesign.trapMap)
  trapArchetype: trapArchetypeSchema.default(null),
  isOptimal: z.boolean().default(false),
  scoreSnapshot: z.number().default(0),
  stageId: stageIdSchema.default("investigation"),
  decisionTimeCategory: decisionTimeCategorySchema.default("deliberate"),
})

const terminalCommandTypeSchema = z.enum(["action", "status", "help", "exploratory"])

const terminalCommandLogSchema = z.object({
  input: z.string(),
  type: terminalCommandTypeSchema,
  timestamp: z.number().min(0),
})

export const saveSessionSchema = z.object({
  scenarioSlug: z.string().min(1).max(200),
  score: z.number().int().min(0),
  maxScore: z.number().int().min(1),
  timeSec: z.number().int().min(0),
  difficulty: z.enum(["easy", "medium", "hard"]),
  outcome: z.enum(["success", "failed", "timeout"]),
  skillProfile: skillProfileSchema,
  actionLog: z.array(actionExecutionLogSchema),
  terminalCommandLog: z.array(terminalCommandLogSchema).default([]),
  actualSequence: z.array(actionIdSchema),
  optimalSequence: z.array(actionIdSchema),
  // Scorer inputs (used by server-side computeSkillProfile — more reliable than client-computed)
  artifactsViewedIds: z.array(z.string()).default([]),
  totalArtifactCount: z.number().int().min(0).default(0),
  // Personalization tracking
  hintCount: z.number().int().min(0).default(0),
  // Optional scenario data for auto-persist
  scenarioData: z.string().optional(),
  scenarioTitle: z.string().max(100).optional(),
  scenarioSubtitle: z.string().max(200).optional(),
  scenarioNarrative: z.string().optional(),
  scenarioCategory: z.string().max(100).optional(),
  scenarioRole: z.string().max(50).optional(),
  scenarioSector: z.string().max(100).optional(),
})

export type SaveSessionInput = z.infer<typeof saveSessionSchema>

// ─── Scenario Library ────────────────────────────────────────────────────────

export const scenarioListQuerySchema = z.object({
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  category: z.string().optional(),
  status: z.enum(["generated", "curated", "archived"]).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

export type ScenarioListQuery = z.infer<typeof scenarioListQuerySchema>

// ─── Session History ─────────────────────────────────────────────────────────

export const sessionHistoryQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

export type SessionHistoryQuery = z.infer<typeof sessionHistoryQuerySchema>
