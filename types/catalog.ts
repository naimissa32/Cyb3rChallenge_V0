/**
 * Types for the Challenge Catalog system.
 *
 * The catalog is a curated set of pre-generated challenges that free users
 * can play at zero marginal cost. Each challenge is inspired by a real
 * CVE/news event and tagged for profile-based recommendations.
 */

// ─── Categories ──────────────────────────────────────────────────────────────

export type CatalogCategory =
  | "cloud"
  | "container"
  | "ransomware"
  | "network"
  | "identity"
  | "web-api"
  | "supply-chain"
  | "apt-zero-day"

export interface CategoryMeta {
  id: CatalogCategory
  label: string
  description: string
  icon: string // Lucide icon name
  color: string // Tailwind color class for accent
  relevantStacks: string[] // Stacks that match this category
}

// ─── Inspired-By Metadata ────────────────────────────────────────────────────

export interface InspiredBy {
  cve: string | null // e.g. "CVE-2025-12345"
  source: string // e.g. "BleepingComputer"
  sourceUrl: string // URL to the original article
  headline: string // Original headline
  publishedAt?: string // ISO date
}

// ─── Catalog Challenge Card (for display) ────────────────────────────────────

export interface CatalogChallenge {
  id: string
  slug: string
  title: string
  subtitle: string
  difficulty: "easy" | "medium" | "hard"
  category: CatalogCategory
  estimatedMinutes?: number
  inspiredBy: InspiredBy
  tags: string[]
  relevantStacks: string[]
  relevantRoles: string[]
  playCount: number
  avgScore: number | null
}

// ─── Catalog API ─────────────────────────────────────────────────────────────

export interface CatalogListQuery {
  category?: CatalogCategory
  difficulty?: "easy" | "medium" | "hard"
  stack?: string // Filter by relevant stack
  role?: string // Filter by relevant role
  limit?: number
  cursor?: string
}

export interface CatalogListResponse {
  challenges: CatalogChallenge[]
  nextCursor: string | null
  total: number
}

// ─── Subscription Tier ───────────────────────────────────────────────────────

export type SubscriptionTier = "free" | "pro" | "team"

export interface TierLimits {
  catalogChallengesPerDay: number
  customGenerationsPerMonth: number
  historyLimit: number | null // null = unlimited
  hasSkillProfile: boolean
  hasDecisionTimeline: boolean
  hasInfraRecommendations: boolean
  hasCisoDashboard: boolean
  hasPostureReport: boolean
  hasSlackIntegration: boolean
  maxAnalysts: number | null // null = unlimited
  exportFormats: ("png" | "pdf")[]
}

export const TIER_LIMITS: Record<SubscriptionTier, TierLimits> = {
  free: {
    catalogChallengesPerDay: 999, // Unlimited catalog access
    customGenerationsPerMonth: 0, // 1 lifetime via freeGenerationsUsed (not monthly)
    historyLimit: 3,
    hasSkillProfile: false,
    hasDecisionTimeline: false,
    hasInfraRecommendations: false,
    hasCisoDashboard: false,
    hasPostureReport: false,
    hasSlackIntegration: false,
    maxAnalysts: 1,
    exportFormats: [],
  },
  pro: {
    catalogChallengesPerDay: 20,
    customGenerationsPerMonth: 15,
    historyLimit: null,
    hasSkillProfile: true,
    hasDecisionTimeline: true,
    hasInfraRecommendations: true,
    hasCisoDashboard: false,
    hasPostureReport: false,
    hasSlackIntegration: false,
    maxAnalysts: 1,
    exportFormats: ["png"],
  },
  team: {
    catalogChallengesPerDay: 50,
    customGenerationsPerMonth: 30,
    historyLimit: null,
    hasSkillProfile: true,
    hasDecisionTimeline: true,
    hasInfraRecommendations: true,
    hasCisoDashboard: true,
    hasPostureReport: true,
    hasSlackIntegration: true,
    maxAnalysts: 20,
    exportFormats: ["png", "pdf"],
  },
}
