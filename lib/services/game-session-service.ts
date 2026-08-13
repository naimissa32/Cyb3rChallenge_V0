/**
 * Game Session Service
 * 
 * Utility functions for managing game sessions
 */

import { prisma } from '@/lib/db/client'
import { logger, LogCategory } from '@/lib/utils/logger'

/**
 * Closes all game sessions for a given challenge (any status).
 * Called when a challenge ends so every play link for that challenge shows "enlace no válido".
 *
 * @param challengeId - The ID of the challenge
 * @returns The number of sessions updated to finished
 */
export async function closeAllSessionsForChallenge(challengeId: string): Promise<number> {
  try {
    const now = new Date()

    // Close every session for this challenge, regardless of current status
    const result = await prisma.gameSession.updateMany({
      where: { challengeId },
      data: {
        status: 'finished',
        finishedAt: now,
      },
    })

    if (result.count > 0) {
      const closed = await prisma.gameSession.findMany({
        where: { challengeId },
        select: { id: true },
      })
      logger.info(LogCategory.API, 'sessions_closed', 'Closed all sessions for challenge', {
        data: {
          challengeId,
          sessionsClosed: result.count,
          sessionIds: closed.map((s) => s.id),
        },
      })
    }

    return result.count
  } catch (error) {
    logger.error(LogCategory.API, 'close_sessions_error', 'Failed to close sessions for challenge', {
      data: { challengeId },
      error: error instanceof Error ? error : new Error(String(error)),
    })
    throw error
  }
}
