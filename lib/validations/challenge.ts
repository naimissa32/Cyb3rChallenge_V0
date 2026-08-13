import { z } from 'zod'

export const optionSchema = z.object({
  text: z.string().min(1, 'Option text is required'),
  order: z.number().int().min(0),
})

export const questionSchema = z
  .object({
    type: z.enum(['multiple-choice', 'open-ended']),
    text: z.string().min(1, 'Question text is required'),
    correctAnswer: z.union([z.string(), z.number()]),
    explanation: z.string().min(1, 'Explanation is required'),
    sources: z.array(z.string()).default([]),
    order: z.number().int().min(0),
    options: z.array(optionSchema).optional(),
  })
  .refine((q) => q.type !== 'multiple-choice' || typeof q.correctAnswer === 'number', {
    message: 'Multiple-choice correctAnswer must be a number (0-based option index)',
    path: ['correctAnswer'],
  })
  .refine((q) => q.type !== 'open-ended' || typeof q.correctAnswer === 'string', {
    message: 'Open-ended correctAnswer must be a string',
    path: ['correctAnswer'],
  })

export const challengeCreateSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  scenario: z.string().min(10, 'Scenario must be at least 10 characters'),
  creatorId: z.string().optional(),
  researchSources: z.array(z.string()).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  questions: z.array(questionSchema).min(1, 'At least one question is required'),
})

export const challengeUpdateSchema = challengeCreateSchema.partial()

export type ChallengeCreateInput = z.infer<typeof challengeCreateSchema>
export type ChallengeUpdateInput = z.infer<typeof challengeUpdateSchema>
export type QuestionInput = z.infer<typeof questionSchema>
export type OptionInput = z.infer<typeof optionSchema>
