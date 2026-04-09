/**
 * Types for the 4-step onboarding flow.
 *
 * The onboarding collects role, company context, tech stack, and IR experience
 * to personalize challenge recommendations and default difficulty.
 */

// ─── Step 1: Role ────────────────────────────────────────────────────────────

export type UserRole =
  | "defender"     // SOC, Blue Team, IR, detection
  | "attacker"     // Red team, pentesting
  | "builder"      // DevSecOps, developers
  | "risk-manager" // CISO, manager, compliance
  | "learner"      // Estudiante, transición de carrera
  | "consultant"   // Freelance, auditoría

export interface RoleOption {
  id: UserRole
  label: string
  description: string
  icon: string // Lucide icon name
}

// ─── Step 2: Company Context ─────────────────────────────────────────────────

export type CompanyContext =
  | "enterprise"   // +500 empleados
  | "medium"       // 50-500 empleados
  | "startup"      // menos de 50
  | "independent"  // sin empresa, academia

export interface ContextOption {
  id: CompanyContext
  label: string
  description: string
}

// ─── Step 3: Tech Stack ──────────────────────────────────────────────────────

export type TechStack =
  | "aws"
  | "gcp"
  | "azure"
  | "kubernetes"
  | "docker"
  | "linux"
  | "windows-ad"
  | "terraform"
  | "github-gitlab"
  | "splunk-siem"
  | "crowdstrike-edr"
  | "on-premise"

export interface StackOption {
  id: TechStack
  label: string
}

// ─── Step 4: Experience ──────────────────────────────────────────────────────

export type ExperienceLevel =
  | "less-than-1"  // Easy · guiado
  | "1-to-3"       // Easy → Medium
  | "3-to-5"       // Medium · real
  | "more-than-5"  // Hard · experto

export interface ExperienceOption {
  id: ExperienceLevel
  label: string
  difficultyLabel: string
  defaultDifficulty: "easy" | "medium" | "hard"
}

// ─── Complete Onboarding Profile ─────────────────────────────────────────────

export interface OnboardingProfile {
  role: UserRole
  context: CompanyContext
  stack: TechStack[]
  experienceYears: ExperienceLevel
  defaultDifficulty: "easy" | "medium" | "hard"
}

// ─── Onboarding Step State ───────────────────────────────────────────────────

export type OnboardingStep = 1 | 2 | 3 | 4

export interface OnboardingState {
  currentStep: OnboardingStep
  profile: Partial<OnboardingProfile>
  isComplete: boolean
}
