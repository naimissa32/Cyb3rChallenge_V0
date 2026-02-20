"use client"

import { useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Clock, Users, CheckCircle2, XCircle, ArrowRight, Loader2 } from "lucide-react"
import { RevealView } from "./reveal-view"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { logger, LogCategory } from "@/lib/utils/logger"

import { useGameSync } from "@/hooks/use-game-sync"
import { useGameTimer } from "@/hooks/use-game-timer"
import { useGameActions } from "@/hooks/use-game-actions"
import { useAutoAdvance } from "@/hooks/use-auto-advance"

import type { RealtimeChannel } from "@supabase/supabase-js"

interface FacilitatorViewProps {
  sessionId: string
}

export function FacilitatorView({ sessionId }: FacilitatorViewProps) {
  const router = useRouter()
  const supabase = createClient()
  const presenceChannelRef = useRef<RealtimeChannel | null>(null)

  // ---------------------------------------------------------------------------
  // Shared hooks – single Realtime channel, server-derived timer, actions
  // ---------------------------------------------------------------------------
  const sync = useGameSync(sessionId)
  const timer = useGameTimer(sync.session)
  const actions = useGameActions(sessionId, sync.isHost)

  const totalQuestions = sync.session?.totalQuestions ?? sync.session?.challenge?.questions?.length ?? 0

  useAutoAdvance({
    session: sync.session,
    isTimerExpired: timer.isExpired,
    allAnswered: sync.allAnswered,
    isHost: sync.isHost,
    totalQuestions,
    advanceToReveal: actions.advanceToReveal,
    advanceToNextQuestion: actions.advanceToNextQuestion,
    endGame: actions.endGame,
  })

  // ---------------------------------------------------------------------------
  // Derived
  // ---------------------------------------------------------------------------
  const status = sync.status
  const currentQuestionIndex = sync.currentQuestion
  const currentQuestion = sync.session?.challenge?.questions?.[currentQuestionIndex] ?? null

  // Build players-with-answered-status for the sidebar list
  const playersWithStatus = sync.players.map((p) => ({
    ...p,
    hasAnswered: sync.answeredPlayerIds.includes(p.id),
  }))

  // ---------------------------------------------------------------------------
  // Presence: track host so players can detect host disconnection
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!supabase || !sessionId) return
    const presenceChannel = supabase
      .channel(`game-presence:${sessionId}`)
      .subscribe(async (st) => {
        if (st !== "SUBSCRIBED") return
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          await presenceChannel.track({ role: "host", userId: user.id })
          logger.debug(LogCategory.REALTIME, "presence_host_tracked", "Host presence tracking started", { sessionId })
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

  // ---------------------------------------------------------------------------
  // Redirect when finished
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (status === "finished") {
      router.push(`/results/${sessionId}`)
    }
  }, [status, sessionId, router])

  // ---------------------------------------------------------------------------
  // Render: loading / not-found
  // ---------------------------------------------------------------------------
  if (sync.isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!sync.session) {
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

  // ---------------------------------------------------------------------------
  // Manual advance handler (facilitator clicks button)
  // ---------------------------------------------------------------------------
  const handleManualAdvance = async () => {
    if (actions.isSubmitting) return
    try {
      if (status === "reveal") {
        if (currentQuestionIndex >= totalQuestions - 1) {
          await actions.endGame()
        } else {
          await actions.advanceToNextQuestion()
        }
      } else if (status === "playing") {
        await actions.advanceToReveal()
      }
    } catch {
      // swallow – hook sets error internally
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Left Panel - Player Status */}
      <div className="w-full lg:w-1/3 border-r border-border flex flex-col bg-card/30">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-lg font-semibold">Facilitator View</h2>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className={`w-4 h-4 ${timer.isExpired ? "text-destructive" : ""}`} />
              <span className={`font-mono ${timer.timeRemainingSeconds <= 10 ? "text-destructive font-bold" : ""}`}>
                {Math.floor(timer.timeRemainingSeconds / 60)}:{(timer.timeRemainingSeconds % 60).toString().padStart(2, "0")}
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
                      {sync.answeredCount} / {sync.totalPlayers}
                    </span>
                  </div>
                  {sync.allAnswered && (
                    <div className="mt-2 p-2 bg-green-500/10 border border-green-500/20 rounded text-sm text-green-600 dark:text-green-400">
                      All players have answered
                    </div>
                  )}
                  {status === "reveal" && (
                    <div className="mt-2 p-2 bg-accent/10 border border-accent/20 rounded text-sm text-accent">
                      Revealing answer...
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
                  Players ({sync.totalPlayers})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {playersWithStatus.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No players yet</p>
                  ) : (
                    playersWithStatus.map((player) => (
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
            onClick={handleManualAdvance}
            disabled={actions.isSubmitting || (status !== "playing" && status !== "reveal")}
            className="w-full"
            size="lg"
          >
            {actions.isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Advancing...
              </>
            ) : status === "reveal" ? (
              currentQuestionIndex >= totalQuestions - 1 ? (
                <>
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Finish Game
                </>
              ) : (
                <>
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Next Question
                </>
              )
            ) : (
              <>
                <ArrowRight className="w-4 h-4 mr-2" />
                {sync.allAnswered || timer.isExpired ? "Reveal Answer" : "Skip to Reveal"}
              </>
            )}
          </Button>
          {sync.allAnswered && status === "playing" && (
            <p className="text-xs text-center text-muted-foreground mt-2">
              All players answered. Auto-advancing shortly...
            </p>
          )}
        </div>
      </div>

      {/* Right Panel - Question Display or Reveal */}
      <div className="flex-1 flex flex-col">
        <div className="p-8">
          <div className="max-w-3xl mx-auto space-y-6">
            {status === "reveal" ? (
              <RevealView
                session={sync.session}
                sessionId={sessionId}
                currentQuestionIndex={currentQuestionIndex}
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
