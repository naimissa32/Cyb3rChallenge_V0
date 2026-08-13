/**
 * Answer Validator Service
 * 
 * Validates player answers for different question types:
 * - Multiple choice: Direct comparison
 * - Open-ended: Regex, keywords, fuzzy matching
 * - CLI commands: Syntax and parameter validation
 */

import { logger, LogCategory } from '@/lib/utils/logger'

export interface ValidationResult {
    isCorrect: boolean
    confidence: number // 0-1, how confident we are in the validation
    reason?: string // Explanation of why it's correct/incorrect
}

/**
 * Validates a multiple-choice answer
 * 
 * @param playerAnswer - The answer index or option text selected by player
 * @param correctAnswer - The correct answer (index or option text)
 * @returns ValidationResult
 */
export function validateMultipleChoice(
    playerAnswer: string | number,
    correctAnswer: string | number
): ValidationResult {
    // Normalize both answers to strings for comparison
    const normalizedPlayer = String(playerAnswer).trim()
    const normalizedCorrect = String(correctAnswer).trim()

    // Direct comparison
    if (normalizedPlayer === normalizedCorrect) {
        return {
            isCorrect: true,
            confidence: 1.0,
            reason: 'Answer matches correct option',
        }
    }

    // Try numeric comparison if both are numbers
    const playerNum = Number(normalizedPlayer)
    const correctNum = Number(normalizedCorrect)
    if (!isNaN(playerNum) && !isNaN(correctNum) && playerNum === correctNum) {
        return {
            isCorrect: true,
            confidence: 1.0,
            reason: 'Answer index matches correct index',
        }
    }

    return {
        isCorrect: false,
        confidence: 1.0,
        reason: 'Answer does not match correct option',
    }
}

/**
 * Validates an open-ended answer using multiple strategies
 * 
 * @param playerAnswer - The text answer from player
 * @param correctAnswer - The correct answer pattern or text
 * @param questionType - Type of question (e.g., 'command', 'text', 'code')
 * @returns ValidationResult
 */
export function validateOpenEnded(
    playerAnswer: string,
    correctAnswer: string,
    questionType?: string
): ValidationResult {
    const normalizedPlayer = playerAnswer.trim().toLowerCase()
    const normalizedCorrect = correctAnswer.trim().toLowerCase()

    // Strategy 1: Exact match (case-insensitive)
    if (normalizedPlayer === normalizedCorrect) {
        return {
            isCorrect: true,
            confidence: 1.0,
            reason: 'Answer matches exactly',
        }
    }

    // Strategy 2: Regex pattern matching
    try {
        // If correctAnswer is a regex pattern (starts and ends with /)
        if (correctAnswer.startsWith('/') && correctAnswer.endsWith('/')) {
            const pattern = correctAnswer.slice(1, -1)
            const regex = new RegExp(pattern, 'i')
            if (regex.test(playerAnswer)) {
                return {
                    isCorrect: true,
                    confidence: 0.9,
                    reason: 'Answer matches regex pattern',
                }
            }
        }
    } catch (error) {
        logger.warn(LogCategory.VALIDATION, 'regex_validation_error', 'Invalid regex pattern', {
            data: { pattern: correctAnswer },
            error: error instanceof Error ? error : new Error(String(error)),
        })
    }

    // Strategy 3: Keyword matching (for command questions)
    if (questionType === 'command' || questionType === 'cli') {
        return validateCommand(playerAnswer, correctAnswer)
    }

    // Strategy 4: Fuzzy matching (check if all key words are present)
    const correctKeywords = extractKeywords(normalizedCorrect)
    const playerKeywords = extractKeywords(normalizedPlayer)

    if (correctKeywords.length > 0) {
        const matchedKeywords = correctKeywords.filter((keyword) =>
            playerKeywords.some((pKeyword) => pKeyword.includes(keyword) || keyword.includes(pKeyword))
        )

        const matchRatio = matchedKeywords.length / correctKeywords.length

        // If 80% or more keywords match, consider it correct
        if (matchRatio >= 0.8) {
            return {
                isCorrect: true,
                confidence: matchRatio,
                reason: `${Math.round(matchRatio * 100)}% of keywords matched`,
            }
        }
    }

    return {
        isCorrect: false,
        confidence: 0.5,
        reason: 'Answer does not match expected pattern or keywords',
    }
}

/**
 * Validates a CLI command answer
 * 
 * @param playerAnswer - The command entered by player
 * @param correctAnswer - The correct command or pattern
 * @returns ValidationResult
 */
function validateCommand(playerAnswer: string, correctAnswer: string): ValidationResult {
    const normalizedPlayer = playerAnswer.trim().toLowerCase()
    const normalizedCorrect = correctAnswer.trim().toLowerCase()

    // Extract command name (first word)
    const playerCommand = normalizedPlayer.split(/\s+/)[0]
    const correctCommand = normalizedCorrect.split(/\s+/)[0]

    // Command name must match
    if (playerCommand !== correctCommand) {
        return {
            isCorrect: false,
            confidence: 0.9,
            reason: `Command name mismatch: expected '${correctCommand}', got '${playerCommand}'`,
        }
    }

    // Extract key parameters/flags
    const correctParams = extractCommandParams(normalizedCorrect)
    const playerParams = extractCommandParams(normalizedPlayer)

    // Check if all required parameters are present
    const requiredParams = correctParams.filter((p) => !p.startsWith('--') || p.includes('='))
    const missingParams = requiredParams.filter(
        (param) => !playerParams.some((p) => p.includes(param) || param.includes(p))
    )

    if (missingParams.length > 0) {
        return {
            isCorrect: false,
            confidence: 0.7,
            reason: `Missing required parameters: ${missingParams.join(', ')}`,
        }
    }

    // If command name matches and key parameters are present, consider correct
    // (we're lenient with exact parameter order/format for MVP)
    return {
        isCorrect: true,
        confidence: 0.85,
        reason: 'Command name and key parameters match',
    }
}

/**
 * Extracts keywords from text (removes common words)
 */
function extractKeywords(text: string): string[] {
    const commonWords = new Set([
        'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
        'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
        'will', 'would', 'should', 'could', 'may', 'might', 'must', 'can', 'this', 'that', 'these', 'those',
    ])

    return text
        .split(/\s+/)
        .map((word) => word.replace(/[^\w]/g, ''))
        .filter((word) => word.length > 2 && !commonWords.has(word.toLowerCase()))
}

/**
 * Extracts parameters/flags from a command
 */
function extractCommandParams(command: string): string[] {
    // Match flags like --flag, -f, --key=value
    const paramRegex = /(--?\w+(?:=\S+)?)/g
    const matches = command.match(paramRegex) || []
    return matches.map((m) => m.toLowerCase())
}

/**
 * Main validation function that routes to appropriate validator
 * 
 * @param questionType - Type of question ('multiple-choice' | 'open-ended')
 * @param playerAnswer - Answer from player
 * @param correctAnswer - Correct answer from question
 * @param questionMetadata - Optional metadata (e.g., question type hint)
 * @returns ValidationResult
 */
export function validateAnswer(
    questionType: string,
    playerAnswer: string | number,
    correctAnswer: string | number,
    questionMetadata?: { type?: string; options?: string[] }
): ValidationResult {
    try {
        if (questionType === 'multiple-choice') {
            return validateMultipleChoice(playerAnswer, correctAnswer)
        } else if (questionType === 'open-ended') {
            return validateOpenEnded(
                String(playerAnswer),
                String(correctAnswer),
                questionMetadata?.type
            )
        } else {
            logger.warn(LogCategory.VALIDATION, 'unknown_question_type', 'Unknown question type', {
                data: { questionType },
            })
            // Default to open-ended validation
            return validateOpenEnded(String(playerAnswer), String(correctAnswer))
        }
    } catch (error) {
        logger.error(LogCategory.VALIDATION, 'validation_error', 'Error validating answer', {
            error: error instanceof Error ? error : new Error(String(error)),
            data: { questionType },
        })
        // On error, default to incorrect
        return {
            isCorrect: false,
            confidence: 0.0,
            reason: 'Validation error occurred',
        }
    }
}
