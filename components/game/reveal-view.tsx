"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, XCircle, Trophy, Zap, Loader2 } from "lucide-react"
import type { GameSessionResponse, ApiResponse, RevealResponse } from "@/types/api"

// ---------------------------------------------------------------------------
// Props – the parent only passes identifiers; RevealView fetches its own data
// ---------------------------------------------------------------------------
interface RevealViewProps {
  session: GameSessionResponse
  sessionId: string
  currentQuestionIndex: number
}

export function RevealView({ session, sessionId, currentQuestionIndex }: RevealViewProps) {
  const [reveal, setReveal] = useState<RevealResponse | null>(null)
  const [loading, setLoading] = useState(true)

  // -------------------------------------------------------------------------
  // Fetch reveal data when component mounts (or question changes)
  // -------------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false

    const fetchReveal = async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/game/sessions/${sessionId}/reveal`)
        if (!res.ok) return
        const data: ApiResponse<RevealResponse> = await res.json()
        if (!cancelled && data.success) {
          setReveal(data.data)
        }
      } catch {
        // swallow – parent auto-advances anyway
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchReveal()
    return () => { cancelled = true }
  }, [sessionId, currentQuestionIndex])

  // -------------------------------------------------------------------------
  // Loading state
  // -------------------------------------------------------------------------
  if (loading || !reveal) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // Sort players for leaderboard
  const sortedPlayers = [...session.players].sort((a, b) => b.score - a.score)

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Correct Answer */}
      <Card className="bg-accent/10 border-accent">
        <CardHeader>
          <CardTitle className="text-lg">✅ Correct Answer</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="p-4 bg-background rounded-lg border-2 border-accent">
            <p className="font-mono text-lg font-semibold">{reveal.correctAnswerText}</p>
          </div>
        </CardContent>
      </Card>

      {/* Player Results */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Team Results</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {reveal.responses.map((response) => (
            <div
              key={response.playerId}
              className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-300 ${
                response.isCorrect
                  ? "bg-green-500/10 border-green-500/20"
                  : "bg-destructive/10 border-destructive/20"
              }`}
            >
              <div className="flex items-center gap-3">
                {response.isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                ) : (
                  <XCircle className="w-5 h-5 text-destructive" />
                )}
                <div>
                  <p className="font-semibold">{response.playerName}</p>
                  <p className="text-xs text-muted-foreground">
                    Answered in {(response.timeTaken / 1000).toFixed(1)}s
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {response.points > 0 ? (
                  <div className="flex items-center gap-1 text-sm font-semibold text-yellow-500">
                    <Zap className="w-4 h-4" />
                    <span>+{response.points} pts</span>
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">+0 pts</span>
                )}
              </div>
            </div>
          ))}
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

      {/* Stats summary */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{reveal.stats.correctCount}/{reveal.stats.totalPlayers} correct ({reveal.stats.correctPercentage}%)</span>
            <span>Avg time: {(reveal.stats.averageTime / 1000).toFixed(1)}s</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
