"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import type {
  ApiResponse,
  ChallengeGenerationRequest,
  ChallengeGenerationResponse,
  GenerationSessionStatus,
} from "@/types/api"

const POLL_INTERVAL_MS = 2500
const MAX_POLL_ATTEMPTS = 96 // ~4 minutes

export type GenerationPhase = "idle" | "starting" | "generating" | "completed" | "error"

interface UseChallengeGenerationResult {
  phase: GenerationPhase
  progress: number
  message: string
  challengeId: string | null
  error: string | null
  generate: (request: ChallengeGenerationRequest) => Promise<void>
  reset: () => void
}

/**
 * Starts a challenge generation via POST /api/challenges/generate and polls
 * GET /api/challenges/generate/[sessionId] until completion or error.
 */
export function useChallengeGeneration(): UseChallengeGenerationResult {
  const [phase, setPhase] = useState<GenerationPhase>("idle")
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState("")
  const [challengeId, setChallengeId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const stopPolling = useCallback((): void => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current)
      pollTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => stopPolling()
  }, [stopPolling])

  const reset = useCallback((): void => {
    stopPolling()
    setPhase("idle")
    setProgress(0)
    setMessage("")
    setChallengeId(null)
    setError(null)
  }, [stopPolling])

  const fail = useCallback(
    (errorMessage: string): void => {
      stopPolling()
      setPhase("error")
      setError(errorMessage)
    },
    [stopPolling]
  )

  const startPolling = useCallback(
    (sessionId: string): void => {
      stopPolling()
      let attempts = 0

      const poll = async (): Promise<void> => {
        attempts++
        if (attempts > MAX_POLL_ATTEMPTS) {
          fail("Generation is taking longer than expected. Please try again.")
          return
        }

        try {
          const response = await fetch(`/api/challenges/generate/${sessionId}`)
          const data: ApiResponse<GenerationSessionStatus> = await response.json()

          if (!data.success) {
            fail(data.error.message || "Failed to get generation status")
            return
          }

          const status = data.data
          setProgress(status.progress)
          if (status.message) {
            setMessage(status.message)
          }

          if (status.status === "completed") {
            stopPolling()
            if (status.challenge?.id) {
              setProgress(100)
              setChallengeId(status.challenge.id)
              setPhase("completed")
            } else {
              fail("Generation finished but no challenge was returned")
            }
          } else if (status.status === "error") {
            fail(status.error || "An error occurred during generation")
          }
          // pending / researching / generating → keep polling
        } catch {
          // Transient network error — keep polling until MAX_POLL_ATTEMPTS
        }
      }

      void poll()
      pollTimerRef.current = setInterval(() => void poll(), POLL_INTERVAL_MS)
    },
    [fail, stopPolling]
  )

  const generate = useCallback(
    async (request: ChallengeGenerationRequest): Promise<void> => {
      reset()
      setPhase("starting")
      setMessage("Starting generation...")

      try {
        const response = await fetch("/api/challenges/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request),
        })

        const data: ApiResponse<ChallengeGenerationResponse> = await response.json()

        if (!data.success) {
          fail(data.error.message || "Failed to start generation")
          return
        }

        setPhase("generating")
        startPolling(data.data.sessionId)
      } catch (err) {
        fail(err instanceof Error ? err.message : "Failed to start generation")
      }
    },
    [fail, reset, startPolling]
  )

  return { phase, progress, message, challengeId, error, generate, reset }
}
