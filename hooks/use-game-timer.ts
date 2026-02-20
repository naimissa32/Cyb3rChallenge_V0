"use client"

/**
 * useGameTimer – derives remaining time from server-authoritative questionStartedAt.
 *
 * Ticks every 100ms via requestAnimationFrame for smooth UI,
 * but exposes values rounded to seconds for display.
 */

import { useState, useEffect, useRef } from "react"
import { getTimerDuration } from "@/lib/game/constants"
import type { GameSessionResponse } from "@/types/api"

export interface GameTimerState {
  /** Remaining time in ms (can be negative right after expiry before advance) */
  timeRemainingMs: number
  /** Remaining time rounded to whole seconds (floor, min 0) */
  timeRemainingSeconds: number
  /** Whether the timer has hit 0 */
  isExpired: boolean
  /** Percentage of time used (0–100) */
  percentageUsed: number
  /** Total timer duration for this question (ms) */
  timerDurationMs: number
}

export function useGameTimer(
  session: GameSessionResponse | null,
): GameTimerState {
  const [now, setNow] = useState(Date.now())
  const rafRef = useRef<number | null>(null)

  // Tick every ~100ms while the game is active
  useEffect(() => {
    const status = session?.status
    if (status !== "playing") {
      // Not ticking during lobby, reveal, or finished
      return
    }

    let mounted = true
    const tick = () => {
      if (!mounted) return
      setNow(Date.now())
      rafRef.current = requestAnimationFrame(() => {
        // throttle to ~100ms
        setTimeout(() => {
          if (mounted) tick()
        }, 100)
      })
    }
    tick()

    return () => {
      mounted = false
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [session?.status, session?.currentQuestion])

  // Derive timer values
  const questionStartedAt = session?.currentQuestionStartedAt
    ? new Date(session.currentQuestionStartedAt).getTime()
    : null

  const currentQ = session?.challenge?.questions?.[session?.currentQuestion ?? 0]
  const questionType = (currentQ?.type ?? "multiple-choice") as "multiple-choice" | "open-ended"
  const timerDurationMs = getTimerDuration(questionType)

  let timeRemainingMs = timerDurationMs
  if (questionStartedAt) {
    const elapsed = now - questionStartedAt
    timeRemainingMs = Math.max(0, timerDurationMs - elapsed)
  }

  const timeRemainingSeconds = Math.ceil(timeRemainingMs / 1000)
  const isExpired = timeRemainingMs <= 0
  const percentageUsed =
    timerDurationMs > 0
      ? Math.min(100, ((timerDurationMs - timeRemainingMs) / timerDurationMs) * 100)
      : 0

  return {
    timeRemainingMs,
    timeRemainingSeconds,
    isExpired,
    percentageUsed,
    timerDurationMs,
  }
}
