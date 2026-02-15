export type GameSessionStatus = 'lobby' | 'playing' | 'finished'

export interface GameSession {
  id: string
  challengeId: string
  hostId?: string | null
  status: GameSessionStatus
  currentQuestion: number
  startedAt?: Date | null
  finishedAt?: Date | null
  createdAt: Date
  players: Player[]
  responses: Response[]
}

export interface Player {
  id: string
  sessionId: string
  name: string
  score: number
  joinedAt: Date
}

export interface Response {
  id: string
  sessionId: string
  questionId: string
  playerId: string
  answer: string
  isCorrect: boolean
  points: number
  answeredAt: Date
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
}
