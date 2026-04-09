/**
 * Types for Simulation Persistence API
 *
 * Covers scenario library, session saving, and user skill profiles.
 */

import type { SkillProfile, ActionId, ActionExecutionLog } from "@/types/simulation"

// ─── Scenario Library ────────────────────────────────────────────────────────

export interface ScenarioSummary {
  id: string
  slug: string
  title: string
  subtitle: string
  difficulty: "easy" | "medium" | "hard"
  category: string
  role: string | null
  sector: string | null
  status: "generated" | "curated" | "catalog" | "archived"
  playCount: number
  avgScore: number | null
  avgTimeSec: number | null
  createdAt: string
}

export interface SaveScenarioInput {
  slug: string
  title: string
  subtitle: string
  narrative: string
  difficulty: "easy" | "medium" | "hard"
  category: string
  role?: string
  sector?: string
  data: string // Full Scenario JSON
}

// ─── Session Saving ──────────────────────────────────────────────────────────

export interface SaveSessionInput {
  scenarioSlug: string
  score: number
  maxScore: number
  timeSec: number
  difficulty: "easy" | "medium" | "hard"
  outcome: "success" | "failed" | "timeout"
  skillProfile: SkillProfile
  actionLog: ActionExecutionLog[]
  actualSequence: ActionId[]
  optimalSequence: ActionId[]
  // Full scenario data (for auto-saving scenario if not yet persisted)
  scenarioData?: string
  scenarioTitle?: string
  scenarioSubtitle?: string
  scenarioNarrative?: string
  scenarioCategory?: string
  scenarioRole?: string
  scenarioSector?: string
}

export interface SessionSummary {
  id: string
  scenarioId: string
  scenarioTitle: string
  scenarioCategory: string
  score: number
  maxScore: number
  timeSec: number
  difficulty: "easy" | "medium" | "hard"
  outcome: "success" | "failed" | "timeout"
  speed: number
  methodology: number
  riskAssess: number
  techDepth: number
  communication: number
  scorePctl: number | null
  createdAt: string
}

// ─── User Profile ────────────────────────────────────────────────────────────

export interface UserSkillProfile {
  /** Aggregated skill averages (last N sessions) */
  current: SkillProfile
  /** Skill profile from first session (baseline) */
  baseline: SkillProfile | null
  /** Delta between current and baseline */
  delta: SkillProfile | null
  /** Total sessions played */
  totalSessions: number
  /** Total unique scenarios played */
  uniqueScenarios: number
  /** Highest badge achieved */
  highestBadge: "expert" | "proficient" | "developing"
  /** Dominant skill key */
  dominantSkill: keyof SkillProfile
  /** Weakest skill key */
  weakestSkill: keyof SkillProfile
  /** Sessions over time for chart data */
  history: SkillHistoryPoint[]
}

export interface SkillHistoryPoint {
  date: string // ISO date
  speed: number
  methodology: number
  riskAssessment: number
  technicalDepth: number
  communication: number
  score: number
}
