import { z } from 'zod'

export const optionSchema = z.object({
  text: z.string().min(1, 'Option text is required'),
  order: z.number().int().min(0),
})

export const questionSchema = z.object({
  type: z.enum(['multiple-choice', 'open-ended']),
  text: z.string().min(1, 'Question text is required'),
  correctAnswer: z.union([z.string(), z.number()]),
  explanation: z.string().min(1, 'Explanation is required'),
  sources: z.array(z.string().url()).default([]),
  order: z.number().int().min(0),
  options: z.array(optionSchema).optional(),
})

export const challengeCreateSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  scenario: z.string().min(10, 'Scenario must be at least 10 characters'),
  creatorId: z.string().optional(),
  questions: z.array(questionSchema).min(1, 'At least one question is required'),
})

export const challengeUpdateSchema = challengeCreateSchema.partial()

// News provenance sent by the create-from-news flow; persisted in Challenge.metadata
export const newsContextSchema = z.object({
  title: z.string().min(1).max(300),
  url: z.string().url().max(2000),
  source: z.string().min(1).max(200),
  category: z.string().min(1).max(50),
  severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
  cves: z.array(z.string().regex(/^CVE-\d{4}-\d{4,7}$/i)).max(10).default([]),
  publishedAt: z.string().max(50),
})

export type ChallengeCreateInput = z.infer<typeof challengeCreateSchema>
export type ChallengeUpdateInput = z.infer<typeof challengeUpdateSchema>
export type QuestionInput = z.infer<typeof questionSchema>
export type OptionInput = z.infer<typeof optionSchema>
export type NewsContextInput = z.infer<typeof newsContextSchema>
