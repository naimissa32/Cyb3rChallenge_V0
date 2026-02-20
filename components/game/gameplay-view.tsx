"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Terminal, Send, Clock, Trophy, AlertTriangle, Loader2 } from "lucide-react"
import { WaitingStateView } from "./waiting-state-view"
import { RevealView } from "./reveal-view"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import type { ApiResponse, GameSessionResponse, GameSessionUpdate, AnswerResponse, NextQuestionResponse } from "@/types/api"
import type { RealtimeChannel } from "@supabase/supabase-js"
import { logger, LogCategory } from "@/lib/utils/logger"

interface GameplayViewProps {
  sessionId: string
}

interface ChatMessage {
  id: string
  sender: "leader" | "system"
  message: string
  timestamp: Date
  type?: "alert" | "update" | "hint"
}

interface Question {
  id: string
  type: "multiple-choice" | "open-ended"
  text: string
  options?: Array<{ id: string; text: string; order: number }>
  correctAnswer?: string | number
  order: number
}

// Use GameSessionResponse from types/api.ts instead of local interface

interface Player {
  id: string
  name: string
  score: number
}

/** Presence payload shape for game-presence channel (Session Owner pattern) */
interface PresencePayload {
  role?: string
  userId?: string | null
  playerId?: string | null
}

const HOST_ABSENT_THRESHOLD_MS = 20000
const HOST_ABSENT_CHECK_INTERVAL_MS = 10000

export function GameplayView({ sessionId }: GameplayViewProps) {
  const router = useRouter()
  const [session, setSession] = useState<GameSessionResponse | null>(null)
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null)
  const [selectedAnswer, setSelectedAnswer] = useState<string | number | null>(null)
  const [openEndedAnswer, setOpenEndedAnswer] = useState("")
  const [playerScore, setPlayerScore] = useState(0)
  const [playerId, setPlayerId] = useState<string | null>(null)
  const [timeRemaining, setTimeRemaining] = useState(30) // seconds - synchronized gameplay
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [isAnswered, setIsAnswered] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [isHost, setIsHost] = useState(false)
  const [answerResult, setAnswerResult] = useState<{ isCorrect: boolean | null; points: number; speedBonus: number; timeTaken: number; playerAnswer: string } | null>(null)
  const [gamePhase, setGamePhase] = useState<'question' | 'waiting' | 'reveal'>('question')
  const [revealData, setRevealData] = useState<{
    question: Question
    correctAnswer: string | number
    correctAnswerText: string
    playerResponses: Array<{
      playerId: string
      playerName: string
      answer: string | number
      isCorrect: boolean
      points: number
      timeTaken: number
    }>
    mood: 'chill' | 'war-room'
  } | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const presenceChannelRef = useRef<RealtimeChannel | null>(null)
  const lastHostSeenAtRef = useRef<number>(Date.now())
  /** Only consider "host absent" after we have seen the host at least once (avoids false positives on join/sync delay) */
  const hasSeenHostOnceRef = useRef<boolean>(false)
  const supabase = createClient()
  const questionStartTimeRef = useRef<number>(Date.now())
  const scenarioAddedRef = useRef<boolean>(false)

  // Use refs for values that don't need to trigger re-subscription
  const sessionRef = useRef<GameSessionResponse | null>(null)
  const currentQuestionRef = useRef<Question | null>(null)
  const playerIdRef = useRef<string | null>(null)

  // Update refs when state changes
  useEffect(() => {
    sessionRef.current = session
  }, [session])

  useEffect(() => {
    currentQuestionRef.current = currentQuestion
  }, [currentQuestion])

  useEffect(() => {
    playerIdRef.current = playerId
  }, [playerId])

  // Fetch session function (defined before useEffect that uses it)
  const fetchSession = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/game/sessions/${sessionId}`)

      if (!response.ok) {
        throw new Error(`Failed to fetch session: ${response.statusText}`)
      }

      const data: ApiResponse<GameSessionResponse> = await response.json()

      if (data.success && data.data) {
        const sessionData = data.data
        if (sessionData.status === 'finished') {
          try {
            window.location.href = `/results/${sessionId}`
          } catch {
            router.push(`/results/${sessionId}`)
          }
          return
        }
        setSession(sessionData)

        // Get current question
        const currentQuestionIndex = sessionData.currentQuestion ?? 0
        let newQuestion: Question | null = null

        if (sessionData.challenge.questions && sessionData.challenge.questions[currentQuestionIndex]) {
          newQuestion = sessionData.challenge.questions[currentQuestionIndex]
        } else if (sessionData.status === 'playing' && sessionData.challenge.questions && sessionData.challenge.questions.length > 0) {
          // If no current question but game is playing, use first question
          newQuestion = sessionData.challenge.questions[0]
        }

        // If question changed, reset answer state
        const timerDuration = 30
        const startedAt = sessionData.currentQuestionStartedAt ? new Date(sessionData.currentQuestionStartedAt).getTime() : null
        const remainingFromServer = startedAt != null ? Math.max(0, timerDuration - Math.floor((Date.now() - startedAt) / 1000)) : timerDuration

        if (newQuestion && (!currentQuestion || currentQuestion.id !== newQuestion.id)) {
          setCurrentQuestion(newQuestion)
          setIsAnswered(false)
          setSelectedAnswer(null)
          setOpenEndedAnswer("")
          setAnswerResult(null) // Reset answer result for new question
          setTimeRemaining(remainingFromServer)
          questionStartTimeRef.current = startedAt != null ? startedAt : Date.now()
        } else if (newQuestion) {
          setCurrentQuestion(newQuestion)
          setTimeRemaining(remainingFromServer)
          questionStartTimeRef.current = startedAt != null ? startedAt : Date.now()
        }

        // Determine if current user is host and get player ID
        if (supabase) {
          const { data: { user } } = await supabase.auth.getUser()
          const isCurrentUserHost = user?.id === sessionData.hostId
          setIsHost(isCurrentUserHost)

          // Try to get player from session players list
          const storedPlayerId = localStorage.getItem(`player_${sessionId}`)

          let foundPlayerId: string | null = null

          // First, try stored playerId
          if (storedPlayerId && sessionData.players.find((p: Player) => p.id === storedPlayerId)) {
            foundPlayerId = storedPlayerId
          }
          // If host and no playerId, try to find player by hostId
          else if (isCurrentUserHost && sessionData.hostId) {
            // For host, we need to find the player entry that matches the host's user ID
            // The hostId in GameSession is the user ID, but the player ID is different
            // We need to find the player entry that was created for the host
            // In MVP, the host should have a player entry created when they start the game
            // Let's check if there's a player with name matching the host or use the first player
            const hostPlayer = sessionData.players.find((p: Player) => {
              // Try to match by checking if player name contains host info or use first player as fallback
              return p.id === storedPlayerId || sessionData.players[0]?.id
            })
            if (hostPlayer) {
              foundPlayerId = hostPlayer.id
              // Save to localStorage for future use
              localStorage.setItem(`player_${sessionId}`, foundPlayerId)
            } else if (sessionData.players.length > 0) {
              // Fallback: use first player if host player not found
              foundPlayerId = sessionData.players[0].id
              localStorage.setItem(`player_${sessionId}`, foundPlayerId)
            }
          }
          // If not host and no playerId, use first available player (fallback for MVP)
          else if (!isCurrentUserHost && sessionData.players.length > 0) {
            // For MVP: if game is already playing and user doesn't have playerId, use first player
            // In production, this should redirect to lobby or create a player
            foundPlayerId = sessionData.players[0].id
            localStorage.setItem(`player_${sessionId}`, foundPlayerId)
          }

          if (foundPlayerId) {
            setPlayerId(foundPlayerId)
            const player = sessionData.players.find((p: Player) => p.id === foundPlayerId)
            if (player) {
              setPlayerScore(player.score)
            }

            // Check if player already answered current question
            if (newQuestion && foundPlayerId) {
              const sessionDataWithAnswers = sessionData as GameSessionResponse & { answeredPlayerIds?: string[]; allPlayersAnswered?: boolean }
              if (sessionDataWithAnswers.answeredPlayerIds && sessionDataWithAnswers.answeredPlayerIds.includes(foundPlayerId)) {
                setIsAnswered(true)
              }
            }
          }
        }

        // Initialize chat with scenario (only once per session to avoid duplicates)
        if (!scenarioAddedRef.current && sessionData.status === 'playing') {
          scenarioAddedRef.current = true
          addChatMessage({
            id: `scenario-${sessionId}`,
            sender: "leader",
            message: sessionData.challenge.scenario || "We detected suspicious activity. Need your immediate attention.",
            timestamp: new Date(),
            type: "alert",
          })

          addChatMessage({
            id: `game-started-${sessionId}`,
            sender: "system",
            message: "Game started. Answer the questions to resolve the incident.",
            timestamp: new Date(),
          })
        }

        questionStartTimeRef.current = Date.now()
      } else {
        throw new Error(data.success === false ? data.error.message : 'Failed to fetch session')
      }
    } catch (error) {
      logger.error(LogCategory.API, 'fetch_session_error', 'Error fetching session', {
        sessionId,
        error: error instanceof Error ? error : new Error(String(error)),
      })
      toast.error('Failed to load game session', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
      })
    } finally {
      setLoading(false)
    }
  }, [sessionId, supabase, chatMessages])

  // Fetch session and current question
  useEffect(() => {
    fetchSession()
  }, [fetchSession])

  // Setup Supabase Realtime subscriptions
  useEffect(() => {
    if (!supabase || !sessionId) {
      logger.warn(LogCategory.REALTIME, 'realtime_setup_skipped', 'Supabase client or sessionId missing', {
        sessionId: sessionId || 'missing',
      })
      return
    }

    logger.info(LogCategory.REALTIME, 'realtime_setup', 'Setting up Realtime subscription', {
      sessionId,
    })

    const channel = supabase
      .channel(`gameplay:${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'game_sessions',
          filter: `id=eq.${sessionId}`,
        },
        (payload) => {
          const updated = payload.new as GameSessionUpdate
          logger.info(LogCategory.REALTIME, 'session_updated', 'Game session updated via Realtime', {
            sessionId,
            data: {
              newStatus: updated.status,
              currentStatus: sessionRef.current?.status,
            },
          })

          // Handle game started (status changed to 'playing')
          if (updated.status === 'playing') {
            const currentStatus = sessionRef.current?.status || 'unknown'
            logger.debug(LogCategory.REALTIME, 'status_check', 'Status check', {
              sessionId,
              data: {
                updatedStatus: updated.status,
                currentStatus,
              },
            })
            if (currentStatus !== 'playing') {
              logger.info(LogCategory.REALTIME, 'game_started', 'Game started via Realtime, fetching session', {
                sessionId,
              })
              // Only reset scenario flag if we're transitioning from lobby to playing
              // Don't reset if we're already in gameplay view but status wasn't set yet
              if (currentStatus === 'lobby' || currentStatus === 'unknown') {
                scenarioAddedRef.current = false
              }
              // Game just started, fetch session to get first question
              // Use setTimeout to ensure Realtime event is fully processed and DB is updated
              setTimeout(() => {
                fetchSession()
              }, 100)
            } else if (!currentQuestionRef.current && updated.current_question !== undefined) {
              // Game is playing but we don't have current question, fetch it
              logger.info(LogCategory.REALTIME, 'fetch_missing_question', 'Game is playing but no question, fetching session', {
                sessionId,
              })
              fetchSession()
            }
          }

          // Handle game finished (status changed to 'finished')
          if (updated.status === 'finished') {
            const endReason = updated.end_reason ?? undefined
            logger.info(LogCategory.REALTIME, 'game_finished', 'Game finished via Realtime, redirecting', {
              sessionId,
              data: { endReason },
            })
            toast.info(endReason === 'host_left' ? 'El host abandonó la partida' : 'Game session has ended', {
              description: endReason === 'host_left' ? 'Redirigiendo...' : 'Redirecting to results...',
            })
            try {
              if (endReason === 'host_left') {
                window.location.href = `/game/ended?sessionId=${sessionId}&endReason=host_left`
              } else {
                window.location.href = `/results/${sessionId}`
              }
            } catch {
              if (endReason === 'host_left') {
                router.push(`/game/ended?sessionId=${sessionId}&endReason=host_left`)
              } else {
                router.push(`/results/${sessionId}`)
              }
            }
            return
          }

          // Handle question change
          if (updated.current_question !== undefined) {
            const newQuestionIndex = updated.current_question
            logger.info(LogCategory.REALTIME, 'question_changed', 'Question changed via Realtime', {
              sessionId,
              data: {
                questionIndex: newQuestionIndex,
              },
            })
            if (sessionRef.current && sessionRef.current.challenge.questions && sessionRef.current.challenge.questions[newQuestionIndex]) {
              const newQuestion = sessionRef.current.challenge.questions[newQuestionIndex]
              setCurrentQuestion(newQuestion)
              setIsAnswered(false)
              setSelectedAnswer(null)
              setOpenEndedAnswer("")
              setAnswerResult(null) // Reset answer result for new question
              // Set timer to 30 seconds for all questions (synchronized gameplay)
              const timerDuration = 30
              setTimeRemaining(timerDuration)
              questionStartTimeRef.current = Date.now()

              // Update session currentQuestion
              setSession({ ...sessionRef.current, currentQuestion: newQuestionIndex })

              // Add system message
              addChatMessage({
                id: Date.now().toString(),
                sender: "system",
                message: `Question ${newQuestionIndex + 1} of ${sessionRef.current.totalQuestions || sessionRef.current.challenge.questions.length}`,
                timestamp: new Date(),
              })
            } else {
              // Question not found in current session, fetch session again
              logger.warn(LogCategory.REALTIME, 'question_not_found', 'Question not found, fetching session', {
                sessionId,
                data: {
                  questionIndex: newQuestionIndex,
                },
              })
              fetchSession()
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'players',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          // Player score updated
          const updatedPlayer = payload.new as Player
          if (updatedPlayer.id === playerIdRef.current) {
            logger.debug(LogCategory.REALTIME, 'player_score_updated', 'Player score updated via Realtime', {
              sessionId,
              data: {
                playerId: updatedPlayer.id,
                newScore: updatedPlayer.score,
              },
            })
            setPlayerScore(updatedPlayer.score)
          }
        }
      )
      .subscribe((status) => {
        logger.info(LogCategory.REALTIME, 'subscription_status', 'Realtime subscription status', {
          sessionId,
          data: {
            status,
          },
        })
        if (status === 'SUBSCRIBED') {
          logger.info(LogCategory.REALTIME, 'subscription_success', 'Successfully subscribed to Realtime channel', {
            sessionId,
          })
        } else if (status === 'CHANNEL_ERROR') {
          logger.error(LogCategory.REALTIME, 'subscription_error', 'Realtime channel error', {
            sessionId,
            error: new Error('Check Supabase dashboard for Realtime enablement'),
          })
          toast.error('Real-time connection error', {
            description: 'Make sure Realtime is enabled for the game_sessions table in Supabase',
          })
        }
      })

    channelRef.current = channel

    return () => {
      logger.info(LogCategory.REALTIME, 'subscription_cleanup', 'Cleaning up Realtime subscription', {
        sessionId,
      })
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
      }
    }
  }, [supabase, sessionId, router, fetchSession])

  // Presence: join game-presence channel and detect if host left (Session Owner pattern)
  useEffect(() => {
    if (!supabase || !sessionId || !session?.hostId) return

    const hostId = session.hostId
    const presenceChannel = supabase
      .channel(`game-presence:${sessionId}`)
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState()
        let hostPresent = false
        for (const key of Object.keys(state)) {
          const presences = state[key] as PresencePayload[]
          for (const p of presences) {
            if (p?.role === 'host' && p?.userId === hostId) {
              hostPresent = true
              break
            }
          }
          if (hostPresent) break
        }
        if (hostPresent) {
          hasSeenHostOnceRef.current = true
          lastHostSeenAtRef.current = Date.now()
        }
      })
      .subscribe(async (status) => {
        if (status !== 'SUBSCRIBED') return
        const { data: { user } } = await supabase.auth.getUser()
        await presenceChannel.track({
          role: 'player',
          userId: user?.id ?? null,
          playerId: playerIdRef.current ?? null,
        })
        lastHostSeenAtRef.current = Date.now()
        logger.debug(LogCategory.REALTIME, 'presence_player_tracked', 'Player presence tracking started', { sessionId })
      })

    presenceChannelRef.current = presenceChannel

    const intervalId = setInterval(async () => {
      if (sessionRef.current?.status === 'finished') return
      const isCurrentHost = sessionRef.current?.hostId && (await supabase.auth.getUser()).data.user?.id === sessionRef.current.hostId
      if (isCurrentHost) return
      // Only end session if we had seen the host at least once and then they disappeared (avoids false "host left" on join/sync delay)
      if (!hasSeenHostOnceRef.current) return
      if (Date.now() - lastHostSeenAtRef.current > HOST_ABSENT_THRESHOLD_MS) {
        clearInterval(intervalId)
        logger.info(LogCategory.REALTIME, 'host_absent_ending', 'Host not in presence, ending session', { sessionId })
        try {
          const res = await fetch(`/api/game/sessions/${sessionId}/end-because-host-left`, { method: 'POST' })
          if (res.ok) {
            window.location.href = `/game/ended?sessionId=${sessionId}&endReason=host_left`
          } else {
            logger.warn(LogCategory.API, 'end_host_left_failed', 'end-because-host-left returned non-OK', {
              sessionId,
              data: { status: res.status },
            })
            toast.error('No se pudo cerrar la sesión')
          }
        } catch (err) {
          logger.error(LogCategory.API, 'end_host_left_error', 'Failed to call end-because-host-left', {
            sessionId,
            error: err instanceof Error ? err : new Error(String(err)),
          })
          toast.error('No se pudo cerrar la sesión')
        }
      }
    }, HOST_ABSENT_CHECK_INTERVAL_MS)

    return () => {
      clearInterval(intervalId)
      if (presenceChannelRef.current) {
        supabase.removeChannel(presenceChannelRef.current)
        presenceChannelRef.current = null
      }
    }
  }, [supabase, sessionId, session?.hostId])

  // Realtime subscription for response updates during waiting state
  useEffect(() => {
    if (!supabase || !sessionId || !isAnswered || !playerId) return

    const waitingChannel = supabase
      .channel(`waiting-state:${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'responses',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          logger.debug(LogCategory.REALTIME, 'response_added', 'New response added during waiting state', {
            sessionId,
            data: {
              responseId: payload.new.id,
            },
          })

          // Refresh session to get updated progress
          fetchSession()

          // Add chat message when someone else responds
          const respondingPlayerId = (payload.new as any).player_id
          if (respondingPlayerId !== playerId && sessionRef.current) {
            const session = sessionRef.current
            const currentCount = (session.currentQuestionResponseCount || 0) + 1
            const totalPlayers = session.players.length
            const percentage = Math.round((currentCount / totalPlayers) * 100)

            let message = "Another team member has submitted their analysis..."
            if (percentage >= 90) {
              message = "Almost there! Most of the team has responded. We're making excellent progress..."
            } else if (percentage >= 75) {
              message = `${currentCount}/${totalPlayers} team members have responded. We're making great progress...`
            } else if (percentage >= 50) {
              message = `${currentCount}/${totalPlayers} team members have responded. We're making progress...`
            } else if (percentage >= 25) {
              message = `${currentCount}/${totalPlayers} team members have responded. Keep it up...`
            }

            addChatMessage({
              id: Date.now().toString(),
              sender: "leader",
              message,
              timestamp: new Date(),
              type: "update",
            })
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'players',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          logger.debug(LogCategory.REALTIME, 'player_score_updated', 'Player score updated during waiting state', {
            sessionId,
            data: {
              playerId: payload.new.id,
              newScore: (payload.new as any).score,
            },
          })

          // Refresh session to get updated scores and ranking
          fetchSession()
        }
      )
      .subscribe()

    return () => {
      if (waitingChannel) {
        supabase.removeChannel(waitingChannel)
      }
    }
  }, [supabase, sessionId, isAnswered, playerId, fetchSession, session])

  // Define addChatMessage before it's used in useEffect
  const addChatMessage = useCallback((message: ChatMessage) => {
    setChatMessages((prev) => {
      // Check if message with same ID already exists to avoid duplicates
      if (prev.find((m) => m.id === message.id)) {
        return prev
      }
      return [...prev, message]
    })
  }, [])

  // Add motivational messages based on player position during waiting state
  useEffect(() => {
    if (!isAnswered || !session || !playerId || !answerResult) return

    const sortedPlayers = [...session.players].sort((a, b) => b.score - a.score)
    const playerPosition = sortedPlayers.findIndex((p) => p.id === playerId) + 1
    const totalPlayers = session.players.length

    // Add motivational message based on position (only once per question)
    const positionMessageId = `position-msg-${session.currentQuestion}`
    const existingMessage = chatMessages.find((msg) => msg.id === positionMessageId)

    if (!existingMessage && answerResult.isCorrect !== null) {
      let motivationalMessage = ""
      if (playerPosition === 1) {
        motivationalMessage = "🏆 You're leading the response! Excellent work!"
      } else if (playerPosition <= 3) {
        motivationalMessage = `🎯 Great work! You're in ${playerPosition === 2 ? "2nd" : "3rd"} place!`
      } else if (playerPosition <= Math.ceil(totalPlayers / 2)) {
        motivationalMessage = "Keep it up! You're doing well."
      }

      if (motivationalMessage) {
        addChatMessage({
          id: positionMessageId,
          sender: "leader",
          message: motivationalMessage,
          timestamp: new Date(),
          type: "update",
        })
      }
    }
  }, [isAnswered, session, playerId, answerResult, chatMessages, addChatMessage])

  // Define handleNextQuestion first (used by transitionToReveal)
  const handleNextQuestion = useCallback(async () => {
    // Only host can advance questions
    if (!sessionRef.current) return

    const currentSession = sessionRef.current

    // Check if game is finished
    if (currentSession.status === 'finished') {
      router.push(`/results/${sessionId}`)
      return
    }

    // Check if game is still playing
    if (currentSession.status !== 'playing') {
      toast.error('Game session is not active')
      return
    }

    if (!isHost) {
      // Non-host players wait for host to advance via Realtime
      addChatMessage({
        id: Date.now().toString(),
        sender: "system",
        message: "Waiting for host to advance to next question...",
        timestamp: new Date(),
      })
      return
    }

    // Host can advance questions
    try {
      logger.info(LogCategory.GAMEPLAY, 'advancing_question', 'Host advancing to next question', {
        sessionId,
        data: {
          currentQuestion: currentSession.currentQuestion,
          totalQuestions: currentSession.totalQuestions,
        },
      })

      const response = await fetch(`/api/game/sessions/${sessionId}/next-question`, {
        method: 'POST',
      })

      if (!response.ok) {
        const errorData = await response.json()
        const errorMessage = errorData.error?.message || 'Failed to advance to next question'

        // If game is finished, redirect to results
        if (errorMessage.includes('finished') || errorMessage.includes('not in playing status')) {
          router.push(`/results/${sessionId}`)
          return
        }

        throw new Error(errorMessage)
      }

      const data: ApiResponse<NextQuestionResponse> = await response.json()

      if (data.success) {
        if (data.data.isFinished) {
          // Game finished, redirect to results
          logger.info(LogCategory.GAMEPLAY, 'game_finished', 'Game finished, redirecting to results', {
            sessionId,
          })
          router.push(`/results/${sessionId}`)
        } else {
          // Question advanced - Realtime will update the UI
          addChatMessage({
            id: Date.now().toString(),
            sender: "system",
            message: "Question advanced. Loading next question...",
            timestamp: new Date(),
          })
        }
      }
    } catch (error) {
      logger.error(LogCategory.API, 'advance_question_error', 'Error advancing question', {
        sessionId,
        data: {
          error: error instanceof Error ? error.message : String(error),
        },
      })

      // Don't show error if game is finished - just redirect
      const errorMessage = error instanceof Error ? error.message : String(error)
      if (errorMessage.includes('finished') || errorMessage.includes('not in playing status')) {
        router.push(`/results/${sessionId}`)
        return
      }

      toast.error('Failed to advance question', {
        description: errorMessage,
      })
    }
  }, [sessionId, isHost, router, addChatMessage])

  // Function to fetch reveal data
  const fetchRevealData = useCallback(async () => {
    if (!currentQuestion || !session) return null

    try {
      const response = await fetch(`/api/game/sessions/${sessionId}/reveal`)
      if (!response.ok) {
        throw new Error('Failed to fetch reveal data')
      }

      const data: ApiResponse<{
        question: Question
        correctAnswer: string | number
        correctAnswerText: string
        responses: Array<{
          playerId: string
          playerName: string
          answer: string | number
          isCorrect: boolean
          points: number
          timeTaken: number
        }>
        mood: 'chill' | 'war-room'
        stats: {
          totalPlayers: number
          correctCount: number
          incorrectCount: number
          correctPercentage: number
          averageTime: number
        }
      }> = await response.json()

      if (data.success && data.data) {
        return {
          question: data.data.question,
          correctAnswer: data.data.correctAnswer,
          correctAnswerText: data.data.correctAnswerText,
          playerResponses: data.data.responses,
          mood: data.data.mood,
        }
      }
      return null
    } catch (error) {
      logger.error(LogCategory.API, 'fetch_reveal_error', 'Error fetching reveal data', {
        sessionId,
        error: error instanceof Error ? error : new Error(String(error)),
      })
      return null
    }
  }, [sessionId, currentQuestion, session])

  // Function to transition to reveal phase
  const transitionToReveal = useCallback(async () => {
    if (gamePhase === 'reveal') return // Already in reveal phase

    const revealDataResult = await fetchRevealData()
    if (revealDataResult) {
      setRevealData(revealDataResult)
      setGamePhase('reveal')
    } else {
      // If reveal data fetch fails, advance directly (fallback)
      logger.warn(LogCategory.GAMEPLAY, 'reveal_fetch_failed', 'Failed to fetch reveal data, advancing directly', {
        sessionId,
      })
      handleNextQuestion()
    }
  }, [gamePhase, fetchRevealData, handleNextQuestion, sessionId])

  // Timer countdown and auto-advance logic
  useEffect(() => {
    if (timeRemaining > 0 && currentQuestion && session?.status === 'playing') {
      const timer = setTimeout(() => setTimeRemaining(timeRemaining - 1), 1000)
      return () => clearTimeout(timer)
    } else if (timeRemaining === 0 && currentQuestion && session?.status === 'playing') {
      // If player hasn't answered, auto-submit (submit null/empty answer)
      if (!isAnswered && playerId) {
        // Auto-submit with null answer (will be marked as incorrect)
        const answer = currentQuestion.type === "multiple-choice" ? null : ""
        // Calculate max time based on question type
        const maxTime = currentQuestion.type === "open-ended" ? 90 : 60
        // We'll submit via API directly to avoid validation issues
        fetch(`/api/game/sessions/${sessionId}/answer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionId: currentQuestion.id,
            playerId,
            answer: answer ?? "",
            timeTaken: maxTime, // Max time based on question type
          }),
        }).catch(() => { }) // Silently fail
        setIsAnswered(true)
      }

      // If timer expires, transition to reveal (host triggers for all)
      if (session?.status === 'playing' && gamePhase === 'waiting') {
        if (isHost) {
          // Host triggers reveal for everyone
          setTimeout(() => {
            if (session?.status === 'playing') {
              transitionToReveal()
            }
          }, 500) // Small delay to ensure all responses are saved
        }
      }
    }
  }, [timeRemaining, isAnswered, currentQuestion, session?.status, isHost, playerId, sessionId, gamePhase, transitionToReveal])

  // Check if all players have answered and transition to reveal (all players)
  useEffect(() => {
    // Only check when game is playing and we're in waiting phase
    if (!session || !currentQuestion || session.status !== 'playing' || gamePhase !== 'waiting') {
      return
    }

    // If player hasn't answered yet, don't check
    if (!isAnswered) {
      return
    }

    const checkAllAnswered = async () => {
      try {
        // Fetch session to get latest response count
        const response = await fetch(`/api/game/sessions/${sessionId}`)
        if (!response.ok) return

        const data: ApiResponse<any> = await response.json()
        if (!data.success || !data.data) return

        const sessionData = data.data as GameSessionResponse & { allPlayersAnswered?: boolean }

        // Check if game is still playing
        if (sessionData.status !== 'playing') {
          // Game finished, stop polling
          return
        }

        // Check if all players have answered
        if (sessionData.allPlayersAnswered) {
          logger.info(LogCategory.GAMEPLAY, 'all_players_answered', 'All players answered, transitioning to reveal', {
            sessionId,
            data: {
              currentQuestion: session.currentQuestion,
              totalPlayers: session.players.length,
              isHost,
            },
          })
          // All players have answered, transition to reveal (all players do this)
          transitionToReveal()
        }
      } catch (error) {
        // Silently fail - this is a background check
        logger.debug(LogCategory.API, 'poll_all_answered_error', 'Error checking all answered status', {
          sessionId,
          data: {
            error: error instanceof Error ? error.message : String(error),
          },
        })
      }
    }

    // Poll every 2 seconds to check if all players have answered
    const interval = setInterval(checkAllAnswered, 2000)
    return () => clearInterval(interval)
  }, [session, currentQuestion, isAnswered, sessionId, transitionToReveal, gamePhase])

  const handleSubmitAnswer = async () => {

    // Prevent multiple submissions
    if (isAnswered || !currentQuestion || !playerId || submitting) {
      if (!playerId) {
        toast.error('Player ID not found. Please refresh the page.')
        logger.error(LogCategory.API, 'submit_answer_no_player', 'Cannot submit answer: playerId is null', {
          sessionId,
        })
      } else if (isAnswered) {
        // Already answered - don't show error, just return silently
        return
      }
      return
    }

    // Check if game is still playing
    if (session?.status !== 'playing') {
      toast.error('Game session is not active')
      return
    }

    try {
      setSubmitting(true)
      // Set isAnswered immediately to prevent double submission
      setIsAnswered(true)

      const answer = currentQuestion.type === "open-ended" ? openEndedAnswer : selectedAnswer

      if (answer === null || (currentQuestion.type === "open-ended" && !openEndedAnswer.trim())) {
        toast.error('Please select or enter an answer')
        setIsAnswered(false) // Reset if validation fails
        setSubmitting(false)
        return
      }

      logger.info(LogCategory.API, 'submit_answer_start', 'Submitting answer', {
        sessionId,
        data: {
          questionId: currentQuestion.id,
          playerId,
          answerType: currentQuestion.type,
        },
      })

      // Calculate time taken
      const timeTaken = Math.floor((Date.now() - questionStartTimeRef.current) / 1000)

      const response = await fetch(`/api/game/sessions/${sessionId}/answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          playerId,
          answer,
          timeTaken,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        const errorMessage = errorData.error?.message || 'Failed to submit answer'

        // If already answered, don't show error - just reset state
        if (errorMessage.includes('already answered')) {
          // Already answered - this is OK, just keep isAnswered=true
          setSubmitting(false)
          return
        }

        // Reset isAnswered for other errors
        setIsAnswered(false)
        throw new Error(errorMessage)
      }

      const data: ApiResponse<AnswerResponse> = await response.json()

      if (data.success && data.data) {
        const { validation, scoring, player } = data.data
        // isAnswered is already set to true above
        setPlayerScore(player.score)

        // Calculate time taken
        const timeTaken = Math.floor((Date.now() - questionStartTimeRef.current) / 1000)

        // Get player answer text
        const playerAnswerText = currentQuestion.type === "open-ended"
          ? openEndedAnswer
          : currentQuestion.options?.find((opt, idx) => idx === selectedAnswer)?.text || `Option ${String.fromCharCode(65 + (selectedAnswer as number))}`

        setAnswerResult({
          isCorrect: validation.isCorrect,
          points: scoring.points,
          speedBonus: scoring.speedBonus || 0,
          timeTaken,
          playerAnswer: playerAnswerText
        })

        // Move to waiting phase after answering
        setGamePhase('waiting')
      }
    } catch (error) {
      logger.error(LogCategory.API, 'submit_answer_error', 'Error submitting answer', {
        sessionId,
        data: {
          questionId: currentQuestion?.id,
        },
        error: error instanceof Error ? error : new Error(String(error)),
      })
      toast.error('Failed to submit answer', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
      })
    } finally {
      setSubmitting(false)
    }
  }


  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!session || !currentQuestion) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">Game session or question not found</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Left Panel - Chat (Slack-like) */}
      <div className="w-full lg:w-1/3 border-r border-border flex flex-col bg-card/30">
        <div className="p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-accent"></div>
            <h2 className="font-mono text-sm font-semibold">Security Lead</h2>
          </div>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.sender === "system" ? "justify-center" : ""
                  }`}
              >
                {msg.sender !== "system" && (
                  <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                    <span className="text-xs font-mono text-accent">SL</span>
                  </div>
                )}
                <div
                  className={`flex-1 ${msg.sender === "system" ? "text-center" : ""
                    }`}
                >
                  {msg.sender !== "system" && (
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono font-semibold">Security Lead</span>
                      <span className="text-xs text-muted-foreground">
                        {msg.timestamp.toLocaleTimeString()}
                      </span>
                      {msg.type === "alert" && (
                        <AlertTriangle className="w-3 h-3 text-destructive" />
                      )}
                    </div>
                  )}
                  <div
                    className={`text-sm rounded-lg p-3 ${msg.sender === "system"
                      ? "text-muted-foreground"
                      : msg.type === "alert"
                        ? "bg-destructive/10 border border-destructive/20"
                        : "bg-card border border-border"
                      }`}
                  >
                    {msg.message}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Right Panel - Decision Console */}
      <div className="flex-1 flex flex-col">
        {/* HUD - Top Bar */}
        <div className="p-4 border-b border-border bg-card/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="font-mono text-sm">
                  {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, "0")}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-accent" />
                <span className="font-mono text-sm font-semibold">{playerScore} pts</span>
              </div>
            </div>
            <div className="text-sm text-muted-foreground font-mono">
              Question {(session.currentQuestion ?? 0) + 1} / {session.totalQuestions ?? session.challenge.questions?.length ?? 0}
            </div>
          </div>
        </div>

        {/* Question Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-3xl mx-auto space-y-6">
            <div>
              <h2 className="text-2xl font-semibold font-mono mb-4">What would you do now?</h2>
              <p className="text-lg text-foreground leading-relaxed">{currentQuestion.text}</p>
            </div>

            {/* Show Reveal View if in reveal phase */}
            {gamePhase === 'reveal' && revealData && currentQuestion ? (
              <RevealView
                session={session}
                currentQuestion={currentQuestion}
                correctAnswer={revealData.correctAnswer}
                playerResponses={revealData.playerResponses}
                mood={revealData.mood}
                onRevealComplete={() => {
                  // After reveal completes, advance to next question
                  setGamePhase('question')
                  setRevealData(null)
                  if (isHost) {
                    handleNextQuestion()
                  }
                }}
              />
            ) : isAnswered && session && answerResult !== null && playerId ? (
              /* Show Waiting State View if answered, otherwise show question options */
              <WaitingStateView
                session={session as GameSessionResponse & {
                  currentQuestionResponseCount?: number
                  allPlayersAnswered?: boolean
                  answeredPlayerIds?: string[]
                }}
                playerId={playerId}
                playerScore={playerScore}
                timeRemaining={timeRemaining}
                isCorrect={answerResult.isCorrect}
                pointsEarned={answerResult.points}
                timeTaken={answerResult.timeTaken}
                speedBonus={answerResult.speedBonus}
                playerAnswer={answerResult.playerAnswer}
              />
            ) : (
              <>
                {currentQuestion.type === "multiple-choice" && currentQuestion.options && (
                  <div className="space-y-3">
                    {currentQuestion.options.map((option, index) => {
                      const isSelected = selectedAnswer === index

                      return (
                        <button
                          key={option.id}
                          onClick={() => !isAnswered && !submitting && setSelectedAnswer(index)}
                          disabled={isAnswered || submitting}
                          className={`w-full text-left p-4 rounded-lg border transition-all ${isSelected
                            ? "border-accent bg-accent/10"
                            : "border-border hover:border-accent/50"
                            }`}
                        >
                          <div className="flex items-start gap-3">
                            <span className="font-mono text-sm text-muted-foreground min-w-[24px]">
                              {String.fromCharCode(65 + index)}.
                            </span>
                            <span className="flex-1">{option.text}</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}

                {currentQuestion.type === "open-ended" && (
                  <Card className="bg-card/50">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Terminal className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-mono text-muted-foreground">Command Line</span>
                      </div>
                      <Input
                        value={openEndedAnswer}
                        onChange={(e) => setOpenEndedAnswer(e.target.value)}
                        placeholder="Enter your command..."
                        disabled={isAnswered || submitting}
                        className="font-mono"
                      />
                    </CardContent>
                  </Card>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={() => {
                      if (!playerId) {
                        toast.error('Player ID not found. Please refresh the page.')
                        logger.error(LogCategory.API, 'submit_answer_no_player', 'Cannot submit answer: playerId is null', {
                          sessionId,
                        })
                        return
                      }
                      handleSubmitAnswer()
                    }}
                    disabled={
                      submitting ||
                      !playerId ||
                      (currentQuestion.type === "multiple-choice" && selectedAnswer === null) ||
                      (currentQuestion.type === "open-ended" && !openEndedAnswer.trim())
                    }
                    className="flex-1"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Submit Answer
                      </>
                    )}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
