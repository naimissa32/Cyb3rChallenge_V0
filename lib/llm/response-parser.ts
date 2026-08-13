/**
 * Response Parser
 * 
 * Parses and validates LLM responses for challenge generation.
 * Handles JSON parsing, Zod validation, and retry logic.
 */

import { challengeCreateSchema, type ChallengeCreateInput } from '@/lib/validations/challenge'
import type { QuestionInput } from '@/lib/validations/challenge'

export interface ParsedChallenge {
  title: string
  scenario: string
  questions: QuestionInput[]
  researchSources: Array<{ cve?: string; incident?: string; url: string }>
}

const MAX_RETRIES = 3

/**
 * Parse LLM response and validate with Zod
 * 
 * @param response - Raw response from LLM (JSON string)
 * @param retryPrompt - Optional function to generate retry prompt if parsing fails
 * @returns Parsed and validated challenge
 */
export async function parseChallengeResponse(
  response: string,
  retryPrompt?: (error: string) => string
): Promise<ParsedChallenge> {
  let lastError: Error | null = null

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      // Step 1: Extract JSON from response (may have markdown code blocks)
      const jsonString = extractJSON(response)

      // Step 2: Parse JSON
      const parsed = JSON.parse(jsonString)

      // Step 3: Validate structure
      const validated = validateChallengeStructure(parsed)

      // Step 4: Validate with Zod
      const zodValidated = challengeCreateSchema.parse(validated)

      // Step 5: Return parsed challenge
      return {
        title: zodValidated.title,
        scenario: zodValidated.scenario,
        questions: zodValidated.questions.map(q => ({
          type: q.type,
          text: q.text,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          sources: q.sources || [],
          order: q.order,
          options: q.options,
        })),
        researchSources: parsed.researchSources || [],
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      
      // If we have a retry prompt function and this isn't the last attempt, prepare retry
      if (retryPrompt && attempt < MAX_RETRIES - 1) {
        const retryMessage = retryPrompt(lastError.message)
        throw new Error(`Parsing failed. Retry with: ${retryMessage}`)
      }
    }
  }

  throw new Error(`Failed to parse challenge after ${MAX_RETRIES} attempts: ${lastError?.message || 'Unknown error'}`)
}

/**
 * Extract JSON from response (handles markdown code blocks)
 */
function extractJSON(response: string): string {
  // Remove markdown code blocks if present
  let cleaned = response.trim()
  
  // Remove ```json or ``` markers
  cleaned = cleaned.replace(/^```json\s*/i, '')
  cleaned = cleaned.replace(/^```\s*/, '')
  cleaned = cleaned.replace(/\s*```$/, '')
  cleaned = cleaned.trim()

  // Try to find JSON object
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/)
  if (jsonMatch) {
    return jsonMatch[0]
  }

  // If no match, return as-is (will fail in JSON.parse if invalid)
  return cleaned
}

/**
 * Validate and normalize challenge structure
 */
function validateChallengeStructure(parsed: unknown): ChallengeCreateInput {
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('Response is not an object')
  }

  const obj = parsed as Record<string, unknown>

  // Validate required fields
  if (typeof obj.title !== 'string' || obj.title.length === 0) {
    throw new Error('Missing or invalid title')
  }

  if (typeof obj.scenario !== 'string' || obj.scenario.length < 10) {
    throw new Error('Missing or invalid scenario (must be at least 10 characters)')
  }

  if (!Array.isArray(obj.questions)) {
    throw new Error('Missing or invalid questions array')
  }

  if (obj.questions.length === 0) {
    throw new Error('Questions array is empty')
  }

  // Validate and normalize questions
  const questions = obj.questions.map((q: unknown, index: number) => {
    if (typeof q !== 'object' || q === null) {
      throw new Error(`Question ${index} is not an object`)
    }

    const question = q as Record<string, unknown>

    // Validate type
    if (question.type !== 'multiple-choice' && question.type !== 'open-ended') {
      throw new Error(`Question ${index} has invalid type: ${question.type}`)
    }
    const type: 'multiple-choice' | 'open-ended' = question.type

    // Validate text
    if (typeof question.text !== 'string' || question.text.length === 0) {
      throw new Error(`Question ${index} has missing or invalid text`)
    }

    // Validate correctAnswer
    let correctAnswer: string | number
    let options: unknown[] | undefined
    if (type === 'multiple-choice') {
      if (typeof question.correctAnswer !== 'number') {
        throw new Error(`Question ${index} (multiple-choice) has invalid correctAnswer: must be a number`)
      }
      // Validate options
      if (!Array.isArray(question.options) || question.options.length < 2) {
        throw new Error(`Question ${index} (multiple-choice) has invalid options: must be array with at least 2 options`)
      }
      // Validate correctAnswer is within bounds
      if (question.correctAnswer < 0 || question.correctAnswer >= question.options.length) {
        throw new Error(`Question ${index} (multiple-choice) has correctAnswer out of bounds`)
      }
      correctAnswer = question.correctAnswer
      options = question.options
    } else {
      // open-ended
      if (typeof question.correctAnswer !== 'string' || question.correctAnswer.length === 0) {
        throw new Error(`Question ${index} (open-ended) has invalid correctAnswer: must be a non-empty string`)
      }
      correctAnswer = question.correctAnswer
    }

    // Validate explanation
    if (typeof question.explanation !== 'string' || question.explanation.length === 0) {
      throw new Error(`Question ${index} has missing or invalid explanation`)
    }

    // Normalize sources
    const sources = Array.isArray(question.sources)
      ? question.sources.filter((s): s is string => typeof s === 'string')
      : []

    return {
      type,
      text: question.text,
      correctAnswer,
      explanation: question.explanation,
      sources,
      order: index,
      options: options?.map((opt: unknown, optIndex: number) => ({
        text: typeof opt === 'string' ? opt : String(opt),
        order: optIndex,
      })),
    }
  })

  return {
    title: obj.title,
    scenario: obj.scenario,
    questions,
  }
}

/**
 * Generate retry prompt with error details
 */
export function generateRetryPrompt(error: string): string {
  return `The previous response had validation errors: ${error}

Please regenerate the challenge ensuring:
1. All required fields are present (title, scenario, questions)
2. Questions array has at least one question
3. Multiple-choice questions have options array and correctAnswer is a number (0-based index)
4. Open-ended questions have correctAnswer as a string
5. All explanations are non-empty strings
6. The JSON is valid and properly formatted

Return only the JSON object, no markdown or additional text.`
}
