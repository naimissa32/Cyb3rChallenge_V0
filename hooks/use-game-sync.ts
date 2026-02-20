"use client"

/**
 * useGameSync – single Realtime channel for synchronized game state.
 *
 * Subscribes to:
 *  - game_sessions (UPDATE) – status, currentQuestion changes
 *  - players (INSERT/UPDATE/DELETE) – joins, score updates
 *  - responses (INSERT) – answer submissions
 *
 * One fallback poll at FALLBACK_POLL_INTERVAL_MS for reconnection recovery.
 */

import { useState, useEffect, useRef, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { FALLBACK_POLL_INTERVAL_MS } from "@/lib/game/constants"
import type { GameSessionResponse, GameSessionUpdate, ApiResponse } from "@/types/api"
import type { RealtimeChannel } from "@supabase/supabase-js"

export interface GameSyncState {
  /** Full session data from the server */
  session: GameSessionResponse | null
  /** Sorted players list (by score desc) */
  players: GameSessionResponse["players"]
  /** Current question index */
  currentQuestion: number
  /** Server status */
  status: GameSessionResponse["status"] | null
  /** How many players answered current question */
  answeredCount: number
  /** Total players in session */
  totalPlayers: number
  /** IDs of players who answered current question */
  answeredPlayerIds: string[]
  /** Whether all players answered current question */
  allAnswered: boolean
  /** Loading state */
  isLoading: boolean
  /** Is current user the host */
  isHost: boolean
  /** Current user's player ID (null if facilitator) */
  playerId: string | null
  /** Current user's score */
  playerScore: number
  /** Force refetch */
  refetch: () => Promise<void>
}

export function useGameSync(sessionId: string): GameSyncState {
  const [session, setSession] = useState<GameSessionResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isHost, setIsHost] = useState(false)
  const [playerId, setPlayerId] = useState<string | null>(null)
  const [playerScore, setPlayerScore] = useState(0)

  const channelRef = useRef<RealtimeChannel | null>(null)
  const sessionRef = useRef<GameSessionResponse | null>(null)
  const supabase = createClient()

  // Keep ref in sync
  useEffect(() => {
    sessionRef.current = session
  }, [session])

  // -------------------------------------------------------------------------
  // Fetch session from API
  // -------------------------------------------------------------------------
  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch(`/api/game/sessions/${sessionId}`)
      if (!res.ok) return
      const data: ApiResponse<GameSessionResponse> = await res.json()
      if (!data.success || !data.data) return

      const s = data.data
      setSession(s)

      // Determine host + playerId
      const { data: { user } } = await supabase!.auth.getUser()
      const host = user?.id === s.hostId
      setIsHost(host)

      // Resolve playerId
      let pid = localStorage.getItem(`player_${sessionId}`)
      if (pid && !s.players.find((p) => p.id === pid)) pid = null

      if (!pid && host && user?.email) {
        const prefix = user.email.split("@")[0]?.toLowerCase()
        const match = prefix
          ? s.players.find((p) => p.name.toLowerCase().includes(prefix))
          : null
        if (match) pid = match.id
      }

      if (pid) {
        setPlayerId(pid)
        localStorage.setItem(`player_${sessionId}`, pid)
        const me = s.players.find((p) => p.id === pid)
        if (me) setPlayerScore(me.score)
      }
    } catch {
      // swallow – fallback poll will retry
    } finally {
      setIsLoading(false)
    }
  }, [sessionId, supabase])

  // Initial fetch
  useEffect(() => {
    fetchSession()
  }, [fetchSession])

  // -------------------------------------------------------------------------
  // Single Realtime channel
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!supabase || !sessionId) return

    const channel = supabase
      .channel(`game-sync:${sessionId}`)
      // game_sessions UPDATE
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "game_sessions",
          filter: `id=eq.${sessionId}`,
        },
        (payload) => {
          const updated = payload.new as GameSessionUpdate
          setSession((prev) => {
            if (!prev) return prev
            return {
              ...prev,
              status: (updated.status as GameSessionResponse["status"]) ?? prev.status,
              currentQuestion: updated.current_question ?? prev.currentQuestion,
              endReason: updated.end_reason ?? prev.endReason,
              // We'll get full data from fetchSession; this is the fast path
              currentQuestionStartedAt: (payload.new as any).current_question_started_at ?? prev.currentQuestionStartedAt,
            }
          })
          // Always fetch full session to get complete data (players, responses, etc.)
          fetchSession()
        },
      )
      // players INSERT
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "players",
          filter: `session_id=eq.${sessionId}`,
        },
        () => fetchSession(),
      )
      // players UPDATE (score changes)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "players",
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const updated = payload.new as { id: string; score: number }
          setSession((prev) => {
            if (!prev) return prev
            return {
              ...prev,
              players: prev.players.map((p) =>
                p.id === updated.id ? { ...p, score: updated.score } : p,
              ),
            }
          })
          if (updated.id === playerId) {
            setPlayerScore(updated.score)
          }
        },
      )
      // responses INSERT (new answers)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "responses",
          filter: `session_id=eq.${sessionId}`,
        },
        () => fetchSession(),
      )
      .subscribe()

    channelRef.current = channel

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
    }
  }, [supabase, sessionId, fetchSession, playerId])

  // -------------------------------------------------------------------------
  // Single fallback poll (reconnection recovery only)
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!sessionId) return

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return
      fetchSession()
    }, FALLBACK_POLL_INTERVAL_MS)

    return () => clearInterval(interval)
  }, [sessionId, fetchSession])

  // -------------------------------------------------------------------------
  // Derived values
  // -------------------------------------------------------------------------
  const players = session?.players ?? []
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score)
  const totalPlayers = players.length
  const answeredPlayerIds = session?.answeredPlayerIds ?? []
  const answeredCount = session?.currentQuestionResponseCount ?? answeredPlayerIds.length
  const allAnswered = session?.allPlayersAnswered ?? (totalPlayers > 0 && answeredCount >= totalPlayers)

  return {
    session,
    players: sortedPlayers,
    currentQuestion: session?.currentQuestion ?? 0,
    status: session?.status ?? null,
    answeredCount,
    totalPlayers,
    answeredPlayerIds,
    allAnswered,
    isLoading,
    isHost,
    playerId,
    playerScore,
    refetch: fetchSession,
  }
}
