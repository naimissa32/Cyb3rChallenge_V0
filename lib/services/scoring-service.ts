/**
 * Scoring Service
 *
 * Tier-based speed bonus system:
 *
 * | % of timer used | Points |
 * |-----------------|--------|
 * | 0–20 %          | 150    |
 * | 20–50 %         | 120    |
 * | 50–80 %         | 100    |
 * | 80–100 %        | 80     |
 * | Timer expired   | 0      |
 *
 * Critical decisions multiply points by 2.
 */

import { logger, LogCategory } from '@/lib/utils/logger'
import { calculatePoints, getTimerDuration, type ScoreResult } from '@/lib/game/constants'

export interface ScoringResult {
    points: number
    tier: ScoreResult['tier']
    isCorrect: boolean
}

/**
 * Calculates points for an answer using the tier-based speed bonus.
 *
 * @param isCorrect - Whether the answer is correct
 * @param timeTakenMs - Time taken in **milliseconds**
 * @param timerDurationMs - Total timer duration in **milliseconds**
 * @param isCritical - Whether this is a critical decision (x2)
 */
export function calculateScore(
    isCorrect: boolean,
    timeTakenMs?: number,
    timerDurationMs?: number,
    isCritical = false,
): ScoringResult {
    // Fallback: if no timing info, give 100 pts for correct
    if (timeTakenMs == null || timerDurationMs == null) {
        return {
            points: isCorrect ? 100 : 0,
            tier: isCorrect ? 'normal' : 'expired',
            isCorrect,
        }
    }

    const result = calculatePoints(isCorrect, timeTakenMs, timerDurationMs, isCritical)
    return {
        points: result.points,
        tier: result.tier,
        isCorrect: result.isCorrect,
    }
}

/**
 * Updates player score in database using atomic increment.
 *
 * @param playerId - Player ID
 * @param pointsToAdd - Points to add to current score
 * @returns Updated score
 */
export async function updatePlayerScore(
    playerId: string,
    pointsToAdd: number,
): Promise<number> {
    const { prisma } = await import('@/lib/db/client')

    try {
        const updatedPlayer = await prisma.player.update({
            where: { id: playerId },
            data: {
                score: { increment: pointsToAdd },
            },
        })

        logger.info(LogCategory.SCORING, 'player_score_updated', 'Player score updated', {
            data: {
                playerId,
                pointsAdded: pointsToAdd,
                newScore: updatedPlayer.score,
            },
        })

        return updatedPlayer.score
    } catch (error) {
        logger.error(LogCategory.SCORING, 'score_update_error', 'Failed to update player score', {
            error: error instanceof Error ? error : new Error(String(error)),
            data: { playerId },
        })
        throw error
    }
}
