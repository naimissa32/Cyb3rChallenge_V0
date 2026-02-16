// Import types
import type { Challenge } from './challenge'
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
