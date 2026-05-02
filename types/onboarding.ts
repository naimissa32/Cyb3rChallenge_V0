/**
 * Types for the 5-step onboarding flow.
 *
 * Step 1: Role      (micro-rol técnico con catálogo normalizado)
 * Step 2: Seniority (experienceLevel) + PreferredFormat
 * Step 3: Context   (tipo de organización y escala)
 * Step 4: Stack     (tecnologías, opcional)
 * Step 5: Objetivo  (primer tema a practicar)
 */

import type { RoleDefinition } from "@/lib/onboarding/role-catalog"
import type { ContextDefinition } from "@/lib/onboarding/context-catalog"
import type { StackDefinition } from "@/lib/onboarding/stack-catalog"

// Re-exportamos para que los componentes solo necesiten importar desde types/
export type { RoleDefinition, ContextDefinition, StackDefinition }

// ─── Step 1: Role ────────────────────────────────────────────────────────────

export type UserRole =
  | "soc-analyst"
  | "security-engineer"
  | "devsecops"
  | "red-team"
  | "ciso"
  | "learner"

// ─── Step 2: Company Context ─────────────────────────────────────────────────

export type CompanyContext =
  | "enterprise"
  | "medium"
  | "startup"
  | "independent"
  | "gobierno"
  | "academia"

// ─── Step 3: Tech Stack ──────────────────────────────────────────────────────

export type TechStack =
  | "aws"
  | "azure"
  | "gcp"
  | "oci"
  | "kubernetes"
  | "docker"
  | "openshift"
  | "linux"
  | "windows-ad"
  | "macos"
  | "terraform"
  | "ansible"
  | "pulumi"
  | "github-gitlab"
  | "jenkins"
  | "splunk-siem"
  | "elk-siem"
  | "sentinel-siem"
  | "crowdstrike-edr"
  | "carbonblack-edr"
  | "okta-iam"
  | "azure-ad"
  | "on-premise"
  | "serverless"
  | "iot-ot"
  | "databases"
  | "saas"
  | "networking"

// ─── Step 4: Experience (Seniority) ──────────────────────────────────────────

export type ExperienceLevel =
  | "junior" // Easy — primeros pasos
  | "ssr"    // Medium — maneja incidentes reales
  | "sr"     // Hard — toma decisiones complejas
  | "expert" // Hard — diseña estrategias y equipos

export interface ExperienceOption {
  id: ExperienceLevel
  label: string
  description: string
  defaultDifficulty: "easy" | "medium" | "hard"
}

// ─── Preferred Format ─────────────────────────────────────────────────────────

export type PreferredFormat = "terminal" | "panel"

// ─── Complete Onboarding Profile ─────────────────────────────────────────────

export interface OnboardingProfile {
  roleId: UserRole
  contextId: CompanyContext
  stack: TechStack[]
  experienceLevel: ExperienceLevel
  defaultDifficulty: "easy" | "medium" | "hard"
  preferredFormat: PreferredFormat
}

// ─── Onboarding Step State ───────────────────────────────────────────────────

export type OnboardingStep = 1 | 2 | 3 | 4 | 5

export interface OnboardingState {
  currentStep: OnboardingStep
  profile: Partial<OnboardingProfile>
  isComplete: boolean
}
