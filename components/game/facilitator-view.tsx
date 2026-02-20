"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Clock, Users, CheckCircle2, XCircle, ArrowRight, Loader2 } from "lucide-react"
import { RevealView } from "./reveal-view"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import type { ApiResponse, GameSessionResponse, GameSessionUpdate, NextQuestionResponse } from "@/types/api"
import type { RealtimeChannel } from "@supabase/supabase-js"
import { logger, LogCategory } from "@/lib/utils/logger"

interface FacilitatorViewProps {
  sessionId: string
}

interface Player {
  id: string
  name: string
  score: number
  hasAnswered: boolean
}

export function FacilitatorView({ sessionId }: FacilitatorViewProps) {
  const router = useRouter()
  const [session, setSession] = useState<GameSessionResponse | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [timeRemaining, setTimeRemaining] = useState(30) // 30 seconds for synchronized gameplay
  const [loading, setLoading] = useState(true)
  const [advancing, setAdvancing] = useState(false)
  const [gamePhase, setGamePhase] = useState<'question' | 'reveal'>('question')
  const [revealData, setRevealData] = useState<{
    question: any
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
  const supabase = createClient()
  const questionStartTimeRef = useRef<number>(Date.now())

  const fetchSession = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/game/sessions/${sessionId}`)

      if (!response.ok) {
        throw new Error(`Failed to fetch session: ${response.statusText}`)
      }

      const data: ApiResponse<GameSessionResponse & { answeredPlayerIds?: string[]; allPlayersAnswered?: boolean }> = await response.json()

      if (data.success && data.data) {
        const sessionData = data.data
        setSession(sessionData)

        // Get current question and server-authoritative timer
        const currentQuestionIndex = sessionData.currentQuestion ?? 0
        const currentQuestion = sessionData.challenge.questions?.[currentQuestionIndex]
        const timerDuration = 30
        const startedAt = sessionData.currentQuestionStartedAt ? new Date(sessionData.currentQuestionStartedAt).getTime() : null
        const remainingFromServer = startedAt != null ? Math.max(0, timerDuration - Math.floor((Date.now() - startedAt) / 1000)) : timerDuration

        // Build players list with answer status
        const answeredPlayerIds = sessionData.answeredPlayerIds || []
        const playersWithStatus: Player[] = sessionData.players.map((p) => ({
          id: p.id,
          name: p.name,
          score: p.score,
          hasAnswered: answeredPlayerIds.includes(p.id),
        }))

        setPlayers(playersWithStatus)
        setTimeRemaining(remainingFromServer)
        questionStartTimeRef.current = startedAt != null ? startedAt : Date.now()

        // Check if game finished
        if (sessionData.status === 'finished') {
          router.push(`/results/${sessionId}`)
        }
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
  }, [sessionId, router])

  useEffect(() => {
    fetchSession()
  }, [fetchSession])

  // Realtime subscription for session updates
  useEffect(() => {
    if (!supabase || !sessionId) {
      return
    }

    logger.info(LogCategory.REALTIME, 'realtime_setup', 'Setting up Realtime subscription for facilitator', {
      sessionId,
    })

    const channel = supabase
      .channel(`facilitator:${sessionId}`)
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
              currentQuestion: updated.current_question,
            },
          })

          if (updated.status === 'finished') {
            try {
              window.location.href = `/results/${sessionId}`
            } catch {
              router.push(`/results/${sessionId}`)
            }
          } else if (updated.current_question !== undefined) {
            // Question changed, fetch updated session
            setTimeout(() => {
              fetchSession()
            }, 100)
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
          // Player score updated, refresh session
          setTimeout(() => {
            fetchSession()
          }, 500)
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'responses',
          filter: `session_id=eq.${sessionId}`,
        },
        () => {
          // New response submitted, refresh session to update answer status
          setTimeout(() => {
            fetchSession()
          }, 500)
        }
      )
      .subscribe((status) => {
        logger.info(LogCategory.REALTIME, 'subscription_status', 'Realtime subscription status', {
          sessionId,
          data: { status },
        })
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

  // Presence: host joins game-presence channel so players can detect if host left (Session Owner)
  useEffect(() => {
    if (!supabase || !sessionId) return
    const presenceChannel = supabase
      .channel(`game-presence:${sessionId}`)
      .subscribe(async (status) => {
        if (status !== 'SUBSCRIBED') return
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          await presenceChannel.track({ role: 'host', userId: user.id })
          logger.debug(LogCategory.REALTIME, 'presence_host_tracked', 'Host presence tracking started', { sessionId })
        }
      })
    presenceChannelRef.current = presenceChannel
    return () => {
      if (presenceChannelRef.current) {
        supabase.removeChannel(presenceChannelRef.current)
        presenceChannelRef.current = null
      }
    }
  }, [supabase, sessionId])

  // Function to fetch reveal data
  const fetchRevealData = useCallback(async () => {
    if (!session?.challenge.questions || session.currentQuestion === undefined) return null

    try {
      const response = await fetch(`/api/game/sessions/${sessionId}/reveal`)
      if (!response.ok) {
        throw new Error('Failed to fetch reveal data')
      }

      const data: ApiResponse<{
        question: any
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
  }, [sessionId, session])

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
  }, [gamePhase, fetchRevealData, sessionId])

  const handleNextQuestion = useCallback(async () => {
    if (!session || advancing) return

    // If in reveal phase, reset to question phase first
    if (gamePhase === 'reveal') {
      setGamePhase('question')
      setRevealData(null)
    }

    try {
      setAdvancing(true)

      const response = await fetch(`/api/game/sessions/${sessionId}/next-question`, {
        method: 'POST',
      })

      if (!response.ok) {
        const errorData = await response.json()
        const errorMessage = errorData.error?.message || 'Failed to advance to next question'

        if (errorMessage.includes('finished') || errorMessage.includes('not in playing status')) {
          router.push(`/results/${sessionId}`)
          return
        }

        throw new Error(errorMessage)
      }

      const data: ApiResponse<NextQuestionResponse> = await response.json()

      if (data.success) {
        if (data.data.isFinished) {
          router.push(`/results/${sessionId}`)
        } else {
          // Question advanced, session will update via Realtime
          toast.success('Question advanced')
        }
      }
    } catch (error) {
      logger.error(LogCategory.API, 'advance_question_error', 'Error advancing question', {
        sessionId,
        error: error instanceof Error ? error : new Error(String(error)),
      })

      if (error instanceof Error && (error.message.includes('finished') || error.message.includes('not in playing status'))) {
        router.push(`/results/${sessionId}`)
        return
      }

      toast.error('Failed to advance question', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
      })
    } finally {
      setAdvancing(false)
    }
  }, [session, advancing, gamePhase, sessionId, router])

  // Timer countdown
  useEffect(() => {
    if (timeRemaining > 0 && session?.status === 'playing' && gamePhase === 'question') {
      const timer = setTimeout(() => setTimeRemaining(timeRemaining - 1), 1000)
      return () => clearTimeout(timer)
    } else if (timeRemaining === 0 && session?.status === 'playing' && gamePhase === 'question') {
      // Timer expired, transition to reveal
      transitionToReveal()
    }
  }, [timeRemaining, session?.status, gamePhase, transitionToReveal])

  // Poll for all players answered status
  useEffect(() => {
    if (!session || session.status !== 'playing') {
      return
    }

    const checkAllAnswered = async () => {
      try {
        const response = await fetch(`/api/game/sessions/${sessionId}`)
        if (!response.ok) return

        const data: ApiResponse<GameSessionResponse & { allPlayersAnswered?: boolean }> = await response.json()
        if (!data.success || !data.data) return

        const sessionData = data.data

        if (sessionData.status !== 'playing' || advancing) {
          return
        }

        // If all players answered, transition to reveal (only if not already advancing and in question phase)
        if (sessionData.allPlayersAnswered && gamePhase === 'question') {
          logger.info(LogCategory.GAMEPLAY, 'all_players_answered', 'All players answered, transitioning to reveal', {
            sessionId,
          })
          transitionToReveal()
        }
      } catch (error) {
        // Log error but don't spam - this is a background check
        logger.error(LogCategory.API, 'poll_error', 'Error checking all answered status', {
          sessionId,
          error: error instanceof Error ? error : new Error(String(error)),
        })
      }
    }

    // Poll every 2 seconds
    const interval = setInterval(checkAllAnswered, 2000)
    return () => clearInterval(interval)
  }, [session, sessionId, advancing, gamePhase, transitionToReveal])

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">Game session not found</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const currentQuestionIndex = session.currentQuestion ?? 0
  const currentQuestion = session.challenge.questions?.[currentQuestionIndex]
  const totalQuestions = session.totalQuestions ?? session.challenge.questions?.length ?? 0
  const answeredCount = players.filter((p) => p.hasAnswered).length
  const totalPlayers = players.length
  const allAnswered = totalPlayers > 0 && answeredCount >= totalPlayers

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Left Panel - Player Status */}
      <div className="w-full lg:w-1/3 border-r border-border flex flex-col bg-card/30">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-lg font-semibold">Facilitator View</h2>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span className="font-mono">
                {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, "0")}
              </span>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {/* Progress Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-mono">Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Question</span>
                    <span className="font-mono font-semibold">
                      {currentQuestionIndex + 1} / {totalQuestions}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Players Responded</span>
                    <span className="font-mono font-semibold">
                      {answeredCount} / {totalPlayers}
                    </span>
                  </div>
                  {allAnswered && (
                    <div className="mt-2 p-2 bg-green-500/10 border border-green-500/20 rounded text-sm text-green-600 dark:text-green-400">
                      All players have answered
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Players List */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-mono flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Players ({totalPlayers})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {players.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No players yet</p>
                  ) : (
                    players.map((player) => (
                      <div
                        key={player.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-border bg-card/50"
                      >
                        <div className="flex items-center gap-3">
                          {player.hasAnswered ? (
                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                          ) : (
                            <XCircle className="w-5 h-5 text-muted-foreground" />
                          )}
                          <div>
                            <p className="font-medium text-sm">{player.name}</p>
                            <p className="text-xs text-muted-foreground">{player.score} pts</p>
                          </div>
                        </div>
                        {player.hasAnswered && (
                          <span className="text-xs text-green-600 dark:text-green-400">Answered</span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </ScrollArea>

        {/* Action Button */}
        <div className="p-4 border-t border-border">
          <Button
            onClick={handleNextQuestion}
            disabled={advancing || session.status !== 'playing'}
            className="w-full"
            size="lg"
          >
            {advancing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Advancing...
              </>
            ) : currentQuestionIndex < totalQuestions - 1 ? (
              <>
                <ArrowRight className="w-4 h-4 mr-2" />
                Advance to Next Question
              </>
            ) : (
              <>
                <ArrowRight className="w-4 h-4 mr-2" />
                Finish Game
              </>
            )}
          </Button>
          {allAnswered && (
            <p className="text-xs text-center text-muted-foreground mt-2">
              All players answered. Click to advance or wait for timer.
            </p>
          )}
        </div>
      </div>

      {/* Right Panel - Question Display or Reveal */}
      <div className="flex-1 flex flex-col">
        <div className="p-8">
          <div className="max-w-3xl mx-auto space-y-6">
            {gamePhase === 'reveal' && revealData && session ? (
              <RevealView
                session={session}
                currentQuestion={revealData.question}
                correctAnswer={revealData.correctAnswer}
                playerResponses={revealData.playerResponses.map((r) => ({
                  playerId: r.playerId,
                  playerName: r.playerName,
                  answer: r.answer,
                  isCorrect: r.isCorrect,
                  points: r.points,
                  timeTaken: r.timeTaken,
                }))}
                mood={revealData.mood}
                onRevealComplete={() => {}}
              />
            ) : currentQuestion ? (
              <>
                <div>
                  <h2 className="text-2xl font-semibold font-mono mb-4">Current Question</h2>
                  <p className="text-lg text-foreground leading-relaxed">{currentQuestion.text}</p>
                </div>

                {currentQuestion.type === "multiple-choice" && currentQuestion.options && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="font-mono text-sm">Options</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {currentQuestion.options.map((option, index) => (
                          <div
                            key={option.id}
                            className="p-3 rounded-lg border border-border bg-card/50"
                          >
                            <div className="flex items-start gap-3">
                              <span className="font-mono text-sm text-muted-foreground min-w-[24px]">
                                {String.fromCharCode(65 + index)}.
                              </span>
                              <span className="flex-1">{option.text}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {currentQuestion.type === "open-ended" && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="font-mono text-sm">Open-ended Question</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">
                        Players are entering their answers in the command line interface.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </>
            ) : (
              <Card>
                <CardContent className="p-6">
                  <p className="text-muted-foreground text-center">No question available</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
