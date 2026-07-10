// Import types
import type { Challenge } from './challenge'
import type { NewsContext } from './conversation'
import type { CompleteResearchResult } from './research'

// Standard API Response Types
export interface ApiSuccessResponse<T> {
  success: true
  data: T
  message?: string
}

export interface ApiErrorResponse {
  success: false
  error: {
    code: string
    message: string
    details?: unknown
  }
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse

// Error Codes
export enum ApiErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  NOT_FOUND = 'NOT_FOUND',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
}

// Challenge Generation API Types
export interface ChallengeGenerationRequest {
  topic: string
  focus?: string
  audience?: string
  questionCount?: number
  includeCommands?: boolean
  warRoomMode?: boolean
  newsContext?: NewsContext
}

export interface ChallengeGenerationResponse {
  success: boolean
  sessionId: string
  message: string
}

export interface GenerationSessionStatus {
  status: 'pending' | 'researching' | 'generating' | 'completed' | 'error'
  progress: number  // 0-100
  message?: string  // Current progress message
  challenge?: Challenge
  error?: string
}

// Research API Types
export interface ResearchRequest {
  topic: string
  keywords?: string[]
  services?: string[]
  timeRange?: string
  maxResults?: number
}

export interface ResearchResponse {
  success: boolean
  data: CompleteResearchResult
  cached: boolean
}

// Game Session API Types
export interface GameSessionResponse {
  id: string
  challengeId: string
  hostId: string | null
  hostParticipates?: boolean
  status: 'lobby' | 'playing' | 'reveal' | 'finished'
  endReason?: string | null // e.g. 'host_left' when session ended because host disconnected
  currentQuestion?: number
  currentQuestionStartedAt?: string | null // ISO date; server-authoritative for timer
  challenge: {
    id: string
    title: string
    scenario: string
    questionCount: number
    questions?: Array<{
      id: string
      type: 'multiple-choice' | 'open-ended'
      text: string
      options?: Array<{ id: string; text: string; order: number }>
      correctAnswer?: string | number
      order: number
    }>
  }
  players: Array<{
    id: string
    name: string
    score: number
    joinedAt: string
  }>
  totalQuestions?: number
  currentQuestionResponseCount?: number
  allPlayersAnswered?: boolean
  answeredPlayerIds?: string[]
}

export interface GameSessionUpdate {
  id: string
  status?: string
  end_reason?: string | null
  current_question?: number
}

export interface JoinGameResponse {
  player: {
    id: string
    name: string
    score: number
  }
  session: GameSessionResponse
}

export interface AnswerResponse {
  validation: {
    isCorrect: boolean
    feedback?: string
    confidence?: number
    reason?: string
  }
  scoring: {
    points: number
    basePoints: number
    speedBonus: number
    timeBonus?: number // Deprecated, use speedBonus instead
  }
  player: {
    id: string
    score: number
  }
}

export interface NextQuestionResponse {
  isFinished: boolean
  currentQuestion?: number
}

export interface RevealResponse {
  question: {
    id: string
    type: 'multiple-choice' | 'open-ended'
    text: string
    order: number
    options?: Array<{ id: string; text: string; order: number }>
  }
  correctAnswer: string | number
  correctAnswerText: string
  responses: Array<{
    playerId: string
    playerName: string
    answer: string | number
    isCorrect: boolean
    points: number
    timeTaken: number
  }>
  mood: 'chill' | 'war-room'
  stats: {
    totalPlayers: number
    correctCount: number
    incorrectCount: number
    correctPercentage: number
    averageTime: number
  }
}

// Helper functions
export function createSuccessResponse<T>(data: T, message?: string): ApiSuccessResponse<T> {
  return {
    success: true,
    data,
    message,
  }
}

export function createErrorResponse(
  code: ApiErrorCode,
  message: string,
  details?: unknown
): ApiErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      details,
    },
  }
}
