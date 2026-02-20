"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Trophy } from "lucide-react"

interface Player {
  id: string
  name: string
  score: number
}

interface PartialRankingProps {
  topPlayers: Player[]
  playerId: string
  playerPosition: number
  totalPlayers: number
}

const getMedalEmoji = (position: number) => {
  switch (position) {
    case 1:
      return "🥇"
    case 2:
      return "🥈"
    case 3:
      return "🥉"
    default:
      return null
  }
}

export function PartialRanking({
  topPlayers,
  playerId,
  playerPosition,
  totalPlayers,
}: PartialRankingProps) {
  // Check if current player is in top 5
  const currentPlayerInTop5 = topPlayers.some((p) => p.id === playerId)
  const currentPlayer = topPlayers.find((p) => p.id === playerId)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-mono flex items-center gap-2">
          <Trophy className="w-4 h-4" />
          Current Ranking (Top 5)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {topPlayers.map((player, index) => {
          const position = index + 1
          const medal = getMedalEmoji(position)
          const isCurrentPlayer = player.id === playerId

          return (
            <div
              key={player.id}
              className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-300 animate-in fade-in slide-in-from-left-2 ${
                isCurrentPlayer
                  ? "bg-accent/20 border-accent"
                  : "bg-card/50 border-border"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-semibold min-w-[32px]">
                  {medal || `${position}.`}
                </span>
                <span className={`text-sm ${isCurrentPlayer ? "font-semibold" : ""}`}>
                  {player.name}
                  {isCurrentPlayer && " (You)"}
                </span>
              </div>
              <span className="font-mono text-sm font-semibold">{player.score} pts</span>
            </div>
          )
        })}

        {/* Show current player position if not in top 5 */}
        {!currentPlayerInTop5 && currentPlayer && (
          <div className="pt-2 border-t border-border">
            <div className="flex items-center justify-between p-2 text-sm text-muted-foreground">
              <span>
                Your position: {playerPosition} / {totalPlayers}
              </span>
              <span className="font-mono font-semibold">{currentPlayer.score} pts</span>
            </div>
          </div>
        )}

        {/* Motivational message based on position */}
        {playerPosition <= 3 && (
          <div className="pt-2 border-t border-border">
            <p className="text-xs text-center text-green-600 dark:text-green-400">
              {playerPosition === 1
                ? "🏆 You're leading the response!"
                : playerPosition === 2
                  ? "🎯 Great work! You're in 2nd place!"
                  : "🎯 Excellent! You're in the top 3!"}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
