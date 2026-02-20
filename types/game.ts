export type GameSessionStatus = 'lobby' | 'playing' | 'reveal' | 'finished'

export interface GameSession {
  id: string
  challengeId: string
  hostId?: string | null
  hostParticipates?: boolean
  status: GameSessionStatus
  currentQuestion: number
  currentQuestionStartedAt?: string | null
  startedAt?: Date | null
  finishedAt?: Date | null
  createdAt: Date
  endReason?: string | null
  players: Player[]
  responses: GameResponse[]
}

export interface Player {
  id: string
  sessionId: string
  name: string
  score: number
  joinedAt: Date
}

export interface GameResponse {
  id: string
  sessionId: string
  questionId: string
  playerId: string
  answer: string
  isCorrect: boolean
  points: number
  timeTaken?: number | null // milliseconds
  answeredAt: Date
}

export interface Question {
  id: string
  type: 'multiple-choice' | 'open-ended'
  text: string
  correctAnswer?: string | number
  explanation?: string
  order: number
  options?: QuestionOption[]
}

export interface QuestionOption {
  id: string
  text: string
  order: number
}

export interface GameSessionCreateInput {
  challengeId: string
  hostId?: string
}

export interface PlayerJoinInput {
  sessionId: string
  name: string
}

export interface AnswerSubmitInput {
  sessionId: string
  questionId: string
  playerId: string
  answer: string | number
  timeTakenMs?: number
}
