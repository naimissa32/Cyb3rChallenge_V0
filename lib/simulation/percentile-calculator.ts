/**
 * Percentile Calculator
 *
 * Computes score percentiles for simulation sessions within the same
 * scenario + difficulty bucket. Called after saving a new session.
 *
 * Uses a simple rank-based percentile: (rank / total) * 100
 * Only computes when there are 5+ sessions in the bucket (minimum sample).
 */

import { prisma } from "@/lib/db/client"

const MIN_SAMPLE_SIZE = 5

/**
 * Recompute percentiles for all sessions in the same scenario+difficulty bucket.
 * Called after a new session is saved.
 */
export async function recomputePercentiles(
  scenarioId: string,
  difficulty: string
): Promise<void> {
  try {
    // Fetch all sessions in this bucket, ordered by score DESC
    const sessions = await prisma.simulationSession.findMany({
      where: { scenarioId, difficulty },
      orderBy: { score: "desc" },
      select: { id: true, score: true },
    })

    if (sessions.length < MIN_SAMPLE_SIZE) return

    // Compute percentile for each session
    // percentile = (number of sessions with lower score / total) * 100
    const total = sessions.length

    for (let i = 0; i < total; i++) {
      const session = sessions[i]!
      // Count how many sessions have a strictly lower score
      const lowerCount = sessions.filter((s) => s.score < session.score).length
      const percentile = Math.round((lowerCount / total) * 100)

      await prisma.simulationSession.update({
        where: { id: session.id },
        data: { scorePctl: percentile },
      })
    }
  } catch (error) {
    // Non-critical — log and continue
    console.error("[recomputePercentiles] Error:", error)
  }
}
