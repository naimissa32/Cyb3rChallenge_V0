/**
 * Scoring Service
 * 
 * Calculates points for player answers:
 * - Base points for correct answers
 * - Optional speed bonus (for MVP, can be disabled)
 */

import { logger, LogCategory } from '@/lib/utils/logger'

export interface ScoringConfig {
    basePoints: number // Points for correct answer
    speedBonusEnabled: boolean // Whether to give speed bonus
    speedBonusMax: number // Maximum speed bonus points
    speedBonusTimeWindow: number // Time window in seconds for max bonus
}

export const DEFAULT_SCORING_CONFIG: ScoringConfig = {
    basePoints: 100,
    speedBonusEnabled: true, // Enabled for synchronized gameplay
    speedBonusMax: 50,
    speedBonusTimeWindow: 10, // 10 seconds for max bonus
}

export interface ScoringResult {
    points: number
    basePoints: number
    speedBonus: number
    isCorrect: boolean
}

/**
 * Calculates points for an answer
 * 
 * @param isCorrect - Whether the answer is correct
 * @param timeTaken - Time taken to answer in seconds (optional)
 * @param config - Scoring configuration (optional, uses default if not provided)
 * @returns ScoringResult
 */
export function calculateScore(
    isCorrect: boolean,
    timeTaken?: number,
    config: ScoringConfig = DEFAULT_SCORING_CONFIG
): ScoringResult {
    if (!isCorrect) {
        return {
            points: 0,
            basePoints: 0,
            speedBonus: 0,
            isCorrect: false,
        }
    }

    let basePoints = config.basePoints
    let speedBonus = 0

    // Calculate speed bonus if enabled and time is provided
    if (config.speedBonusEnabled && timeTaken !== undefined && timeTaken > 0) {
        if (timeTaken <= config.speedBonusTimeWindow) {
            // Linear bonus: max bonus if answered within time window
            speedBonus = config.speedBonusMax
        } else {
            // Decrease bonus linearly after time window
            const timeOverWindow = timeTaken - config.speedBonusTimeWindow
            const bonusDecay = Math.max(0, 1 - timeOverWindow / config.speedBonusTimeWindow)
            speedBonus = Math.round(config.speedBonusMax * bonusDecay)
        }
    }

    const totalPoints = basePoints + speedBonus

    return {
        points: totalPoints,
        basePoints,
        speedBonus,
        isCorrect: true,
    }
}

/**
 * Updates player score in database
 * 
 * @param playerId - Player ID
 * @param pointsToAdd - Points to add to current score
 * @returns Updated score
 */
export async function updatePlayerScore(
    playerId: string,
    pointsToAdd: number
): Promise<number> {
    const { prisma } = await import('@/lib/db/client')

    try {
        // Get current player
        const player = await prisma.player.findUnique({
            where: { id: playerId },
        })

        if (!player) {
            throw new Error(`Player not found: ${playerId}`)
        }

        // Update score
        const updatedPlayer = await prisma.player.update({
            where: { id: playerId },
            data: {
                score: player.score + pointsToAdd,
            },
        })

        logger.info(LogCategory.SCORING, 'player_score_updated', 'Player score updated', {
            playerId,
            previousScore: player.score,
            pointsAdded: pointsToAdd,
            newScore: updatedPlayer.score,
        })

        return updatedPlayer.score
    } catch (error) {
        logger.error(LogCategory.SCORING, 'score_update_error', 'Failed to update player score', {
            error: error instanceof Error ? error : new Error(String(error)),
            playerId,
        })
        throw error
    }
}
