"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, XCircle, Trophy, Zap } from "lucide-react"
import type { GameSessionResponse } from "@/types/api"

interface Question {
  id: string
  type: "multiple-choice" | "open-ended"
  text: string
  options?: Array<{ id: string; text: string; order: number }>
  correctAnswer?: string | number
  order: number
}

interface PlayerResponse {
  playerId: string
  playerName: string
  answer: string | number
  isCorrect: boolean
  points: number
  timeTaken: number
}

interface RevealViewProps {
  session: GameSessionResponse
  currentQuestion: Question
  correctAnswer: string | number
  playerResponses: PlayerResponse[]
  mood: "chill" | "war-room"
  onRevealComplete: () => void
}

export function RevealView({
  session,
  currentQuestion,
  correctAnswer,
  playerResponses,
  mood,
  onRevealComplete,
}: RevealViewProps) {
  const [countdown, setCountdown] = useState(4)

  // Auto-advance after 3-4 seconds. Defer onRevealComplete to next tick so we don't
  // update parent (GameplayView) during this component's setState (avoids React warning).
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setTimeout(() => onRevealComplete(), 0)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [onRevealComplete])

  // Get correct answer text
  const correctAnswerText =
    currentQuestion.type === "multiple-choice"
      ? currentQuestion.options?.find(
          (opt, idx) => idx === (correctAnswer as number)
        )?.text || `Option ${String.fromCharCode(65 + (correctAnswer as number))}`
      : String(correctAnswer)

  // Calculate statistics
  const totalPlayers = playerResponses.length
  const correctCount = playerResponses.filter((r) => r.isCorrect).length
  const incorrectCount = totalPlayers - correctCount
  const correctPercentage = totalPlayers > 0 ? Math.round((correctCount / totalPlayers) * 100) : 0

  // Get Security Lead message based on mood
  const getSecurityLeadMessage = () => {
    if (mood === "chill") {
      return `😎 Nice! Most of you got it. ${correctCount} of ${totalPlayers} contained the threat effectively.`
    } else {
      return `🔥 Mixed results. ${correctCount} of you made the right call. ${incorrectCount} of you... let's learn from this.`
    }
  }

  // Sort players by score for leaderboard
  const sortedPlayers = [...session.players].sort((a, b) => b.score - a.score)

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Security Lead Message */}
      <Card className={mood === "chill" ? "bg-green-500/10 border-green-500/20" : "bg-orange-500/10 border-orange-500/20"}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-accent"></div>
            <span className="font-mono text-sm">Security Lead</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-lg font-semibold">{getSecurityLeadMessage()}</p>
        </CardContent>
      </Card>

      {/* Correct Answer */}
      <Card className="bg-accent/10 border-accent">
        <CardHeader>
          <CardTitle className="text-lg">✅ Correct Answer</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="p-4 bg-background rounded-lg border-2 border-accent">
            <p className="font-mono text-lg font-semibold">{correctAnswerText}</p>
          </div>
        </CardContent>
      </Card>

      {/* Player Results */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Team Results</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {playerResponses.map((response) => {
            const player = session.players.find((p) => p.id === response.playerId)
            const isCorrect = response.isCorrect

            return (
              <div
                key={response.playerId}
                className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-300 ${
                  isCorrect
                    ? "bg-green-500/10 border-green-500/20"
                    : "bg-destructive/10 border-destructive/20"
                }`}
              >
                <div className="flex items-center gap-3">
                  {isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  ) : (
                    <XCircle className="w-5 h-5 text-destructive" />
                  )}
                  <div>
                    <p className="font-semibold">{response.playerName}</p>
                    <p className="text-xs text-muted-foreground">
                      Answered in {response.timeTaken.toFixed(1)}s
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {response.points > 0 && (
                    <div className="flex items-center gap-1 text-sm font-semibold text-yellow-500">
                      <Zap className="w-4 h-4" />
                      <span>+{response.points} pts</span>
                    </div>
                  )}
                  {response.points === 0 && (
                    <span className="text-sm text-muted-foreground">+0 pts</span>
                  )}
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>

      {/* Live Leaderboard */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {sortedPlayers.slice(0, 5).map((player, index) => {
              const medal = index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : null

              return (
                <div
                  key={player.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card/50"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-semibold min-w-[32px]">
                      {medal || `${index + 1}.`}
                    </span>
                    <span className="font-semibold">{player.name}</span>
                  </div>
                  <span className="font-mono text-sm font-semibold">{player.score} pts</span>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Countdown */}
      <Card>
        <CardContent className="p-4">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              Next question in {countdown}...
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
