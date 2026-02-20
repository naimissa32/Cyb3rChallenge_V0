"use client"

/**
 * useAutoAdvance – host-only hook that automatically drives game progression.
 *
 * Rules:
 *  - When status === 'playing' AND (allAnswered OR timer expired):
 *      → call advanceToReveal() after AUTO_ADVANCE_DELAY_MS
 *  - When status === 'reveal':
 *      → call advanceToNextQuestion() (or endGame) after REVEAL_DURATION_MS
 *
 * Debounced to prevent double-calls.
 */

import { useEffect, useRef } from "react"
import { AUTO_ADVANCE_DELAY_MS, REVEAL_DURATION_MS } from "@/lib/game/constants"
import type { GameSessionResponse } from "@/types/api"

interface UseAutoAdvanceOptions {
  /** Full session data */
  session: GameSessionResponse | null
  /** Whether timer has expired */
  isTimerExpired: boolean
  /** Whether all players answered */
  allAnswered: boolean
  /** Whether current user is host */
  isHost: boolean
  /** Total number of questions */
  totalQuestions: number
  /** Advance to reveal phase */
  advanceToReveal: () => Promise<void>
  /** Advance to next question */
  advanceToNextQuestion: () => Promise<void>
  /** End the game */
  endGame: () => Promise<void>
}

export function useAutoAdvance({
  session,
  isTimerExpired,
  allAnswered,
  isHost,
  totalQuestions,
  advanceToReveal,
  advanceToNextQuestion,
  endGame,
}: UseAutoAdvanceOptions): void {
  const advancingRef = useRef(false)

  const status = session?.status
  const currentQuestion = session?.currentQuestion ?? 0
  const isLastQuestion = currentQuestion >= totalQuestions - 1

  // -----------------------------------------------------------------------
  // playing → reveal  (when timer expires OR all answered)
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (!isHost || status !== "playing") return
    if (!isTimerExpired && !allAnswered) return

    const timeout = setTimeout(async () => {
      if (advancingRef.current) return
      advancingRef.current = true
      try {
        await advanceToReveal()
      } catch {
        // Swallow – may already be in reveal from another client
      } finally {
        advancingRef.current = false
      }
    }, AUTO_ADVANCE_DELAY_MS)

    return () => clearTimeout(timeout)
  }, [isHost, status, isTimerExpired, allAnswered, advanceToReveal])

  // -----------------------------------------------------------------------
  // reveal → playing/finished  (after REVEAL_DURATION_MS)
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (!isHost || status !== "reveal") return

    const timeout = setTimeout(async () => {
      if (advancingRef.current) return
      advancingRef.current = true
      try {
        if (isLastQuestion) {
          await endGame()
        } else {
          await advanceToNextQuestion()
        }
      } catch {
        // Swallow – may already have transitioned
      } finally {
        advancingRef.current = false
      }
    }, REVEAL_DURATION_MS)

    return () => clearTimeout(timeout)
  }, [isHost, status, isLastQuestion, advanceToNextQuestion, endGame])
}
