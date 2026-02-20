"use client"

/**
 * GameplayView – thin orchestrator component.
 *
 * All state lives in hooks:
 *  - useGameSync   → session, players, status, answeredCount, etc.
 *  - useGameTimer  → derived from server questionStartedAt
 *  - useGameActions → submit, advance, start, end
 *  - useAutoAdvance → host-only auto-progression
 *
 * This component only routes to the correct sub-view based on server status.
 */

import { useState, useCallback, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Terminal, Send, Clock, Trophy, AlertTriangle, Loader2 } from "lucide-react"
import { WaitingStateView } from "./waiting-state-view"
import { RevealView } from "./reveal-view"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { useGameSync } from "@/hooks/use-game-sync"
import { useGameTimer } from "@/hooks/use-game-timer"
import { useGameActions } from "@/hooks/use-game-actions"
import { useAutoAdvance } from "@/hooks/use-auto-advance"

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

export function GameplayView({ sessionId }: GameplayViewProps) {
  const router = useRouter()

  // -----------------------------------------------------------------------
  // Hooks
  // -----------------------------------------------------------------------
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

  // -----------------------------------------------------------------------
  // Local UI state
  // -----------------------------------------------------------------------
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [openEndedAnswer, setOpenEndedAnswer] = useState("")
  const [hasAnswered, setHasAnswered] = useState(false)
  const [answerResult, setAnswerResult] = useState<{
    isCorrect: boolean | null
    points: number
    tier: string
    timeTakenMs: number
    playerAnswer: string
  } | null>(null)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const scenarioAddedRef = useRef(false)
  const questionStartRef = useRef<number>(Date.now())
  const prevQuestionIndexRef = useRef<number>(-1)

  // Derived
  const currentQ = sync.session?.challenge?.questions?.[sync.currentQuestion] ?? null
  const status = sync.status

  // -----------------------------------------------------------------------
  // Reset answer state when question changes
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (sync.currentQuestion !== prevQuestionIndexRef.current && currentQ) {
      prevQuestionIndexRef.current = sync.currentQuestion
      setHasAnswered(false)
      setSelectedAnswer(null)
      setOpenEndedAnswer("")
      setAnswerResult(null)
      questionStartRef.current = sync.session?.currentQuestionStartedAt
        ? new Date(sync.session.currentQuestionStartedAt).getTime()
        : Date.now()

      // Check if player already answered this question
      if (sync.playerId && sync.answeredPlayerIds.includes(sync.playerId)) {
        setHasAnswered(true)
      }
    }
  }, [sync.currentQuestion, currentQ, sync.playerId, sync.answeredPlayerIds, sync.session?.currentQuestionStartedAt])

  // -----------------------------------------------------------------------
  // Scenario chat message (once per session)
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (!scenarioAddedRef.current && status === "playing" && sync.session) {
      scenarioAddedRef.current = true
      addChatMessage({
        id: `scenario-${sessionId}`,
        sender: "leader",
        message: sync.session.challenge.scenario || "We detected suspicious activity. Need your immediate attention.",
        timestamp: new Date(),
        type: "alert",
      })
    }
  }, [status, sync.session, sessionId])

  // -----------------------------------------------------------------------
  // Redirect on finished
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (status === "finished") {
      const endReason = sync.session?.endReason
      if (endReason === "host_left") {
        router.push(`/game/ended?sessionId=${sessionId}&endReason=host_left`)
      } else {
        router.push(`/results/${sessionId}`)
      }
    }
  }, [status, sync.session?.endReason, sessionId, router])

  // -----------------------------------------------------------------------
  // Auto-submit when timer expires (player side)
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (timer.isExpired && !hasAnswered && sync.playerId && currentQ && status === "playing") {
      setHasAnswered(true)
      actions.submitAnswer({
        questionId: currentQ.id,
        playerId: sync.playerId,
        answer: "",
        timeTakenMs: timer.timerDurationMs,
      }).catch(() => {})
    }
  }, [timer.isExpired, hasAnswered, sync.playerId, currentQ, status, actions, timer.timerDurationMs])

  // -----------------------------------------------------------------------
  // Helpers
  // -----------------------------------------------------------------------
  const addChatMessage = useCallback((msg: ChatMessage) => {
    setChatMessages((prev) => {
      if (prev.find((m) => m.id === msg.id)) return prev
      return [...prev, msg]
    })
  }, [])

  const handleSubmitAnswer = async () => {
    if (hasAnswered || !currentQ || !sync.playerId || actions.isSubmitting) return

    const answer = currentQ.type === "open-ended" ? openEndedAnswer : selectedAnswer
    if (answer === null || (currentQ.type === "open-ended" && !openEndedAnswer.trim())) {
      toast.error("Please select or enter an answer")
      return
    }

    setHasAnswered(true)
    const timeTakenMs = Date.now() - questionStartRef.current

    try {
      const result = await actions.submitAnswer({
        questionId: currentQ.id,
        playerId: sync.playerId,
        answer,
        timeTakenMs,
      })

      if (result) {
        const playerAnswerText =
          currentQ.type === "open-ended"
            ? openEndedAnswer
            : currentQ.options?.find((_, idx) => idx === selectedAnswer)?.text ?? `Option ${String.fromCharCode(65 + (selectedAnswer as number))}`

        setAnswerResult({
          isCorrect: result.validation.isCorrect,
          points: result.scoring.points,
          tier: (result.scoring as any).tier ?? "normal",
          timeTakenMs,
          playerAnswer: playerAnswerText,
        })
      }
    } catch {
      setHasAnswered(false)
      toast.error("Failed to submit answer")
    }
  }

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------
  if (sync.isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!sync.session || !currentQ) {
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

  // Determine what to show in the right panel
  const renderRightPanel = () => {
    // REVEAL phase – everyone sees this simultaneously (server-synced)
    if (status === "reveal") {
      return (
        <RevealView
          session={sync.session!}
          sessionId={sessionId}
          currentQuestionIndex={sync.currentQuestion}
        />
      )
    }

    // PLAYING + already answered → waiting view
    if (status === "playing" && hasAnswered && answerResult) {
      return (
        <WaitingStateView
          session={sync.session!}
          playerId={sync.playerId!}
          playerScore={sync.playerScore}
          timeRemaining={timer.timeRemainingSeconds}
          isCorrect={answerResult.isCorrect}
          pointsEarned={answerResult.points}
          timeTaken={Math.round(answerResult.timeTakenMs / 1000)}
          speedBonus={0}
          playerAnswer={answerResult.playerAnswer}
        />
      )
    }

    // PLAYING + not answered → question view
    return (
      <>
        {currentQ.type === "multiple-choice" && currentQ.options && (
          <div className="space-y-3">
            {currentQ.options.map((option, index) => (
              <button
                key={option.id}
                onClick={() => !hasAnswered && !actions.isSubmitting && setSelectedAnswer(index)}
                disabled={hasAnswered || actions.isSubmitting}
                className={`w-full text-left p-4 rounded-lg border transition-all ${
                  selectedAnswer === index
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
            ))}
          </div>
        )}

        {currentQ.type === "open-ended" && (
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
                disabled={hasAnswered || actions.isSubmitting}
                className="font-mono"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmitAnswer()
                }}
              />
            </CardContent>
          </Card>
        )}

        <div className="flex gap-3 pt-4">
          <Button
            onClick={handleSubmitAnswer}
            disabled={
              actions.isSubmitting ||
              !sync.playerId ||
              (currentQ.type === "multiple-choice" && selectedAnswer === null) ||
              (currentQ.type === "open-ended" && !openEndedAnswer.trim())
            }
            className="flex-1"
          >
            {actions.isSubmitting ? (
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
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Left Panel - Chat (Slack-like) */}
      <div className="w-full lg:w-1/3 border-r border-border flex flex-col bg-card/30">
        <div className="p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-accent" />
            <h2 className="font-mono text-sm font-semibold">Security Lead</h2>
          </div>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.sender === "system" ? "justify-center" : ""}`}
              >
                {msg.sender !== "system" && (
                  <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                    <span className="text-xs font-mono text-accent">SL</span>
                  </div>
                )}
                <div className={`flex-1 ${msg.sender === "system" ? "text-center" : ""}`}>
                  {msg.sender !== "system" && (
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono font-semibold">Security Lead</span>
                      <span className="text-xs text-muted-foreground">
                        {msg.timestamp.toLocaleTimeString()}
                      </span>
                      {msg.type === "alert" && <AlertTriangle className="w-3 h-3 text-destructive" />}
                    </div>
                  )}
                  <div
                    className={`text-sm rounded-lg p-3 ${
                      msg.sender === "system"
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
                <Clock className={`w-4 h-4 ${timer.isExpired ? "text-destructive" : "text-muted-foreground"}`} />
                <span className={`font-mono text-sm ${timer.timeRemainingSeconds <= 10 ? "text-destructive font-bold" : ""}`}>
                  {Math.floor(timer.timeRemainingSeconds / 60)}:
                  {(timer.timeRemainingSeconds % 60).toString().padStart(2, "0")}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-accent" />
                <span className="font-mono text-sm font-semibold">{sync.playerScore} pts</span>
              </div>
            </div>
            <div className="text-sm text-muted-foreground font-mono">
              Question {sync.currentQuestion + 1} / {totalQuestions}
            </div>
          </div>
        </div>

        {/* Question Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-3xl mx-auto space-y-6">
            <div>
              <h2 className="text-2xl font-semibold font-mono mb-4">What would you do now?</h2>
              <p className="text-lg text-foreground leading-relaxed">{currentQ.text}</p>
            </div>

            {renderRightPanel()}
          </div>
        </div>
      </div>
    </div>
  )
}
