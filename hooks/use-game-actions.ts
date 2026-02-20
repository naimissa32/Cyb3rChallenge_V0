"use client"

/**
 * useGameActions – encapsulates all game mutations.
 *
 * Host-only actions (advance, start, end) are guarded.
 * Player actions (submitAnswer) are available to all.
 */

import { useState, useCallback } from "react"
import type { ApiResponse, AnswerResponse } from "@/types/api"

export interface SubmitAnswerPayload {
  questionId: string
  playerId: string
  answer: string | number
  timeTakenMs: number
}

export interface GameActionsState {
  /** Host: start the game (lobby → playing) */
  startGame: () => Promise<void>
  /** Host: transition to reveal (playing → reveal) */
  advanceToReveal: () => Promise<void>
  /** Host: advance to next question (reveal → playing) */
  advanceToNextQuestion: () => Promise<void>
  /** Host: finish the game (reveal → finished) */
  endGame: () => Promise<void>
  /** Player: submit an answer */
  submitAnswer: (payload: SubmitAnswerPayload) => Promise<AnswerResponse | null>
  /** Whether any action is in flight */
  isSubmitting: boolean
  /** Last error message */
  error: string | null
}

export function useGameActions(
  sessionId: string,
  isHost: boolean,
): GameActionsState {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Shared helper for advance calls
  const advance = useCallback(
    async (action: string) => {
      if (!isHost) return
      setIsSubmitting(true)
      setError(null)
      try {
        const res = await fetch(`/api/game/sessions/${sessionId}/advance`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        })
        if (!res.ok) {
          const data = await res.json().catch(() => null)
          throw new Error(data?.error?.message ?? `Advance failed (${res.status})`)
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        setError(msg)
        throw err
      } finally {
        setIsSubmitting(false)
      }
    },
    [sessionId, isHost],
  )

  const startGame = useCallback(() => advance("start"), [advance])
  const advanceToReveal = useCallback(() => advance("to_reveal"), [advance])
  const advanceToNextQuestion = useCallback(() => advance("to_next_question"), [advance])
  const endGame = useCallback(() => advance("to_finished"), [advance])

  const submitAnswer = useCallback(
    async (payload: SubmitAnswerPayload): Promise<AnswerResponse | null> => {
      setIsSubmitting(true)
      setError(null)
      try {
        const res = await fetch(`/api/game/sessions/${sessionId}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        if (!res.ok) {
          const data = await res.json().catch(() => null)
          const msg = data?.error?.message ?? `Answer failed (${res.status})`
          // "already answered" is non-fatal
          if (msg.includes("already answered")) return null
          throw new Error(msg)
        }
        const data: ApiResponse<AnswerResponse> = await res.json()
        if (data.success) return data.data
        return null
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        setError(msg)
        throw err
      } finally {
        setIsSubmitting(false)
      }
    },
    [sessionId],
  )

  return {
    startGame,
    advanceToReveal,
    advanceToNextQuestion,
    endGame,
    submitAnswer,
    isSubmitting,
    error,
  }
}
