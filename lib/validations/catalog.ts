/**
 * Zod validation schemas for the catalog system.
 */

import { z } from "zod"

export const catalogCategorySchema = z.enum([
  "cloud",
  "container",
  "ransomware",
  "network",
  "identity",
  "web-api",
  "supply-chain",
  "apt-zero-day",
])

export const catalogListQuerySchema = z.object({
  category: catalogCategorySchema.optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  stack: z.string().optional(),
  role: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().optional(),
})

export type CatalogListQueryInput = z.infer<typeof catalogListQuerySchema>

export const inspiredBySchema = z.object({
  cve: z.string().nullable(),
  source: z.string(),
  sourceUrl: z.string().url(),
  headline: z.string(),
  publishedAt: z.string().optional(),
})

export type InspiredByInput = z.infer<typeof inspiredBySchema>
