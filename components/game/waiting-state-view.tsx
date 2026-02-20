"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Clock, CheckCircle2, XCircle } from "lucide-react"
import { TeamProgressBar } from "./team-progress-bar"
import { PartialRanking } from "./partial-ranking"
import type { GameSessionResponse } from "@/types/api"

interface WaitingStateViewProps {
  session: GameSessionResponse & {
    currentQuestionResponseCount?: number
    allPlayersAnswered?: boolean
    answeredPlayerIds?: string[]
  }
  playerId: string
  playerScore: number
  timeRemaining: number
  isCorrect: boolean | null
  pointsEarned: number
  timeTaken: number
  speedBonus: number
  playerAnswer: string
  /** When the user answered incorrectly, show the correct answer for learning */
  correctAnswerText?: string | null
}

export function WaitingStateView({
  session,
  playerId,
  playerScore,
  timeRemaining,
  isCorrect,
  pointsEarned,
  timeTaken,
  speedBonus,
  playerAnswer,
  correctAnswerText,
}: WaitingStateViewProps) {
  const totalPlayers = session.players.length
  const currentQuestionResponseCount = session.currentQuestionResponseCount ?? 0
  const answeredPlayerIds = session.answeredPlayerIds || []

  // Calculate ranking
  const sortedPlayers = [...session.players].sort((a, b) => b.score - a.score)
  const top5 = sortedPlayers.slice(0, 5)
  const playerPosition = sortedPlayers.findIndex((p) => p.id === playerId) + 1

  // Calculate progress percentage
  const progressPercentage = totalPlayers > 0 ? Math.round((currentQuestionResponseCount / totalPlayers) * 100) : 0

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Answer Submitted Badge */}
      <Card
        className={
          isCorrect
            ? "bg-green-500/10 border-green-500/20"
            : isCorrect === false
              ? "bg-destructive/10 border-destructive/20"
              : "bg-card/50 border-border"
        }
      >
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-3">
            {isCorrect === true ? (
              <CheckCircle2 className="w-6 h-6 text-green-500" />
            ) : isCorrect === false ? (
              <XCircle className="w-6 h-6 text-destructive" />
            ) : (
              <CheckCircle2 className="w-6 h-6 text-muted-foreground" />
            )}
            <div className="flex-1">
              <p className="font-semibold">Answer Locked ✓</p>
              {isCorrect === true && (
                <p className="text-sm text-muted-foreground">
                  +{pointsEarned} points • Great decision!
                </p>
              )}
              {isCorrect === false && (
                <>
                  <p className="text-sm text-muted-foreground">
                    No points • Let's review the correct solution
                  </p>
                  {correctAnswerText && (
                    <div className="mt-2 p-3 rounded-lg bg-accent/10 border border-accent/20">
                      <p className="text-xs text-muted-foreground mb-1">Correct answer:</p>
                      <p className="font-mono text-sm font-semibold text-foreground">{correctAnswerText}</p>
                    </div>
                  )}
                </>
              )}
              {isCorrect === null && (
                <p className="text-sm text-muted-foreground">
                  Waiting for validation...
                </p>
              )}
            </div>
          </div>
          
          {/* Player Answer Display */}
          <div className="pt-2 border-t border-border/50">
            <p className="text-xs text-muted-foreground mb-1">Your answer:</p>
            <p className="font-mono text-sm font-semibold">{playerAnswer}</p>
          </div>
          
          {/* Time and Speed Bonus */}
          <div className="flex items-center justify-between pt-2 border-t border-border/50">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Responded in {timeTaken.toFixed(1)}s
              </span>
            </div>
            {speedBonus > 0 && isCorrect && (
              <div className="flex items-center gap-1 text-sm font-semibold text-yellow-500">
                <span>⚡</span>
                <span>Speed bonus: +{speedBonus} pts</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Team Progress */}
      <TeamProgressBar
        current={currentQuestionResponseCount}
        total={totalPlayers}
        players={session.players}
        answeredPlayerIds={answeredPlayerIds}
        currentPlayerId={playerId}
      />

      {/* Partial Ranking */}
      <PartialRanking
        topPlayers={top5}
        playerId={playerId}
        playerPosition={playerPosition}
        totalPlayers={totalPlayers}
      />

      {/* Timer and Status */}
      <Card className={timeRemaining <= 10 && timeRemaining > 0 ? "border-amber-500/50 bg-amber-500/5" : ""}>
        <CardContent className="p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className={`w-4 h-4 ${timeRemaining <= 10 && timeRemaining > 0 ? "text-amber-500" : "text-muted-foreground"}`} />
                <span className="font-mono text-sm font-semibold">
                  {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, "0")}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                {session.allPlayersAnswered
                  ? "All team members responded. Moving to reveal..."
                  : `Waiting for ${totalPlayers - currentQuestionResponseCount} more player${totalPlayers - currentQuestionResponseCount === 1 ? '' : 's'}...`}
              </p>
            </div>
            
            {/* Low time warning */}
            {timeRemaining <= 10 && timeRemaining > 0 && !session.allPlayersAnswered && (
              <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                Time is running out. Waiting for final responses...
              </p>
            )}
            
            {/* Auto-advance countdown */}
            {timeRemaining > 0 && !session.allPlayersAnswered && (
              <div className="text-xs text-muted-foreground">
                Auto-advance in: {timeRemaining}s
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
