/**
 * Conversation Types
 * 
 * Types for managing conversation state in the Chat Orchestrator.
 */

export type ConversationStage =
  | 'greeting'
  | 'topic'
  | 'focus'
  | 'audience'
  | 'format'
  | 'warroom'
  | 'confirm'
  | 'generating'
  | 'completed'
  | 'error'

export type FocusArea = 'technical' | 'vulnerabilities' | 'best-practices' | 'mixed'
export type AudienceLevel = 'junior' | 'mid' | 'senior' | 'mixed'

export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  metadata?: Record<string, unknown>
}

/**
 * Provenance of a challenge generated from a news item.
 * Persisted in Challenge.metadata as { inspiredBy: NewsContext }.
 */
export interface NewsContext {
  title: string
  url: string
  source: string
  category: string
  severity: string
  cves: string[]
  publishedAt: string
}

export interface CollectedParams {
  topic?: string
  services?: string[]
  focus?: FocusArea
  audience?: AudienceLevel
  questionCount?: number
  includeCommands?: boolean
  warRoomMode?: boolean
  newsContext?: NewsContext
}

export interface ConversationState {
  sessionId: string
  userId?: string
  stage: ConversationStage
  collected: CollectedParams
  history: Message[]
  progress?: number  // 0-100, current generation progress
  progressMessage?: string  // Current progress message
  lastUpdate: Date
  expiresAt: Date
}

export interface ConversationSession {
  id: string
  userId?: string | null
  stage: string
  collectedParams: string // JSON string of CollectedParams
  history: string // JSON string of Message[]
  createdAt: Date
  updatedAt: Date
  expiresAt: Date
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp?: string
}

export interface ChatResponse {
  message: string
  stage: ConversationStage
  collected?: CollectedParams
  isComplete?: boolean
  nextAction?: string
  progress?: number
}
