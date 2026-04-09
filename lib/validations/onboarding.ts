/**
 * Zod validation schemas for the onboarding flow.
 */

import { z } from "zod"

export const userRoleSchema = z.enum([
  "defender",
  "attacker",
  "builder",
  "risk-manager",
  "learner",
  "consultant",
])

export const companyContextSchema = z.enum([
  "enterprise",
  "medium",
  "startup",
  "independent",
])

export const techStackSchema = z.enum([
  "aws",
  "gcp",
  "azure",
  "kubernetes",
  "docker",
  "linux",
  "windows-ad",
  "terraform",
  "github-gitlab",
  "splunk-siem",
  "crowdstrike-edr",
  "on-premise",
])

export const experienceLevelSchema = z.enum([
  "less-than-1",
  "1-to-3",
  "3-to-5",
  "more-than-5",
])

export const onboardingProfileSchema = z.object({
  role: userRoleSchema,
  context: companyContextSchema,
  stack: z.array(techStackSchema).default([]),
  experienceYears: experienceLevelSchema,
  defaultDifficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
})

export type OnboardingProfileInput = z.infer<typeof onboardingProfileSchema>
