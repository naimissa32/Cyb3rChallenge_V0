export type QuestionType = 'multiple-choice' | 'open-ended'

export type ChallengeStatus = 'draft' | 'published' | 'archived'

export interface Challenge {
  id: string
  title: string
  scenario: string
  creatorId?: string | null
  researchSources?: string[] | null  // JSON array of source URLs used in research
  metadata?: Record<string, unknown> | null  // JSON object for additional metadata
  createdAt: Date
  updatedAt: Date
  status: ChallengeStatus
  questions: Question[]
}

export interface Question {
  id: string
  challengeId: string
  type: QuestionType
  text: string
  correctAnswer: string | number
  explanation: string
  sources: string[]
  order: number
  options?: Option[]
}

export interface Option {
  id: string
  questionId: string
  text: string
  order: number
}

export interface ChallengeCreateInput {
  title: string
  scenario: string
  creatorId?: string
  researchSources?: string[] | null
  metadata?: Record<string, unknown> | null
  status?: ChallengeStatus
  questions: QuestionCreateInput[]
}

export interface QuestionCreateInput {
  type: QuestionType
  text: string
  correctAnswer: string | number
  explanation: string
  sources: string[]
  order: number
  options?: OptionCreateInput[]
}

export interface OptionCreateInput {
  text: string
  order: number
}
