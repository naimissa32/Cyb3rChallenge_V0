import { z } from 'zod'

// Research Query Schema
export const researchQuerySchema = z.object({
  topic: z.string().min(1, 'Topic is required'),
  keywords: z.array(z.string()).default([]),
  services: z.array(z.string()).optional(),
  timeRange: z.union([
    z.object({
      start: z.date(),
      end: z.date(),
    }),
    z.string(), // "last 6 months", "2024", etc.
  ]).optional(),
  maxResults: z.number().int().min(1).max(100).default(20),
  focus: z.enum(['vulnerabilities', 'incidents', 'techniques', 'all']).default('all'),
})

// CVE Schema
export const cveSchema = z.object({
  cve: z.string().regex(/^CVE-\d{4}-\d{4,7}$/, 'Invalid CVE format'),
  title: z.string().min(1),
  severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE']),
  cvssScore: z.number().min(0).max(10),
  cvssVector: z.string().optional(),
  affectedSystems: z.array(z.string()),
  attackVectors: z.array(z.string()),
  description: z.string().min(1),
  published: z.string(), // ISO date string
  references: z.array(z.string().url()),
  exploitability: z.enum(['exploited', 'poc', 'theoretical', 'unknown']),
})

// CISA KEV Schema
export const cisaKevSchema = z.object({
  cve: z.string().regex(/^CVE-\d{4}-\d{4,7}$/, 'Invalid CVE format'),
  vendorProject: z.string().min(1),
  product: z.string().min(1),
  vulnerabilityName: z.string().min(1),
  dateAdded: z.string(), // ISO date string
  shortDescription: z.string().min(1),
  requiredAction: z.string(),
  dueDate: z.string(), // ISO date string
  notes: z.string(),
})

// Security Incident Schema
export const securityIncidentSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  summary: z.string().min(1),
  date: z.string(), // ISO date string
  affectedOrganizations: z.array(z.string()),
  attackType: z.array(z.string()),
  impact: z.string(),
  source: z.string().url(),
  references: z.array(z.string().url()),
})

// Research Result Schema
export const researchResultSchema = z.object({
  source: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  cves: z.array(z.string()).optional(),
  date: z.string(), // ISO date string
  relevance: z.number().min(0).max(1),
  keyFacts: z.array(z.string()),
  type: z.enum(['cve', 'incident', 'advisory', 'article', 'documentation']),
})

// Research Request Schema (for API)
export const researchRequestSchema = z.object({
  topic: z.string().min(1, 'Topic is required'),
  keywords: z.array(z.string()).optional(),
  services: z.array(z.string()).optional(),
  timeRange: z.string().optional(),
  maxResults: z.number().int().min(1).max(100).optional(),
})

// Research Response Schema
export const researchResponseSchema = z.object({
  success: z.boolean(),
  data: z.any(), // CompleteResearchResult - complex type, validate separately
  cached: z.boolean(),
})

// Type exports
export type ResearchQueryInput = z.infer<typeof researchQuerySchema>
export type ResearchRequestInput = z.infer<typeof researchRequestSchema>
export type CVEInput = z.infer<typeof cveSchema>
export type SecurityIncidentInput = z.infer<typeof securityIncidentSchema>
export type ResearchResultInput = z.infer<typeof researchResultSchema>
