/**
 * Zod validation schemas for the onboarding flow.
 *
 * Step 1: Role (micro-rol técnico)
 * Step 2: Context (tipo de organización)
 * Step 3: Stack (tecnologías, opcional)
 * Step 4: Experience (seniority) + PreferredFormat
 */

import { z } from "zod"

export const userRoleSchema = z.enum([
  "soc-analyst",
  "security-engineer",
  "devsecops",
  "red-team",
  "ciso",
  "learner",
])

export const companyContextSchema = z.enum([
  "enterprise",
  "medium",
  "startup",
  "independent",
  "gobierno",
  "academia",
])

export const techStackSchema = z.enum([
  // Cloud
  "aws",
  "azure",
  "gcp",
  "oci",
  // Infra / Containers
  "kubernetes",
  "docker",
  "openshift",
  // OS
  "linux",
  "windows-ad",
  "macos",
  // IaC
  "terraform",
  "ansible",
  "pulumi",
  // CI/CD
  "github-gitlab",
  "jenkins",
  // SIEM
  "splunk-siem",
  "elk-siem",
  "sentinel-siem",
  // EDR
  "crowdstrike-edr",
  "carbonblack-edr",
  // IAM
  "okta-iam",
  "azure-ad",
  // Other
  "on-premise",
  "serverless",
  "iot-ot",
  "databases",
  "saas",
  "networking",
])

export const experienceLevelSchema = z.enum([
  "junior",
  "ssr",
  "sr",
  "expert",
])

export const preferredFormatSchema = z.enum(["terminal", "panel"])

export const onboardingProfileSchema = z.object({
  roleId: userRoleSchema,
  contextId: companyContextSchema,
  stack: z.array(techStackSchema).default([]),
  experienceLevel: experienceLevelSchema,
  defaultDifficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  preferredFormat: preferredFormatSchema.optional().default("terminal"),
})

export type OnboardingProfileInput = z.infer<typeof onboardingProfileSchema>
