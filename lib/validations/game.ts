import { z } from 'zod'

export const gameSessionCreateSchema = z.object({
  challengeId: z.string().min(1, 'Challenge ID is required'),
  hostId: z.string().optional(),
  hostParticipates: z.boolean().optional().default(true), // Default to true for backward compatibility
})

export const playerJoinSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required'),
  name: z.string().min(1, 'Name is required').max(50),
})

export const answerSubmitSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required'),
  questionId: z.string().min(1, 'Question ID is required'),
  playerId: z.string().min(1, 'Player ID is required'),
  answer: z.union([z.string(), z.number()]),
})

export type GameSessionCreateInput = z.infer<typeof gameSessionCreateSchema>
export type PlayerJoinInput = z.infer<typeof playerJoinSchema>
export type AnswerSubmitInput = z.infer<typeof answerSubmitSchema>
