"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Trophy, Medal, Award, ArrowLeft, Share2, BookOpen } from "lucide-react"
import Link from "next/link"

interface ResultsViewProps {
  sessionId: string
}

interface PlayerResult {
  id: string
  name: string
  score: number
  correctAnswers: number
  totalQuestions: number
  rank: number
}

// Mock data
const MOCK_RESULTS: PlayerResult[] = [
  { id: "1", name: "Alice", score: 500, correctAnswers: 5, totalQuestions: 5, rank: 1 },
  { id: "2", name: "Bob", score: 400, correctAnswers: 4, totalQuestions: 5, rank: 2 },
  { id: "3", name: "Charlie", score: 300, correctAnswers: 3, totalQuestions: 5, rank: 3 },
]

export function ResultsView({ sessionId }: ResultsViewProps) {
  const [results, setResults] = useState<PlayerResult[]>(MOCK_RESULTS)
  const [currentPlayerId] = useState("1") // TODO: Get from session

  useEffect(() => {
    // TODO: Fetch results from API
  }, [sessionId])

  const currentPlayer = results.find((p) => p.id === currentPlayerId)
  const topThree = results.slice(0, 3)

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-6 h-6 text-yellow-500" />
      case 2:
        return <Medal className="w-6 h-6 text-gray-400" />
      case 3:
        return <Award className="w-6 h-6 text-amber-600" />
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <Link href="/challenges">
            <Button variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Challenges
            </Button>
          </Link>
          <h1 className="text-3xl font-semibold font-mono mb-2">Game Results</h1>
          <p className="text-sm text-muted-foreground">Final leaderboard and scores</p>
        </div>

        {/* Podium - Top 3 */}
        {topThree.length > 0 && (
          <div className="mb-8">
            <div className="flex items-end justify-center gap-4 mb-6">
              {/* 2nd Place */}
              {topThree[1] && (
                <div className="flex flex-col items-center">
                  <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mb-2">
                    {getRankIcon(2)}
                  </div>
                  <div className="text-center">
                    <p className="font-mono font-semibold">{topThree[1].name}</p>
                    <p className="text-sm text-muted-foreground">{topThree[1].score} pts</p>
                  </div>
                  <div className="w-24 h-32 bg-card border border-border rounded-t-lg mt-4"></div>
                </div>
              )}

              {/* 1st Place */}
              {topThree[0] && (
                <div className="flex flex-col items-center">
                  <div className="w-20 h-20 rounded-full bg-accent/20 flex items-center justify-center mb-2 border-2 border-accent">
                    {getRankIcon(1)}
                  </div>
                  <div className="text-center">
                    <p className="font-mono font-semibold text-lg">{topThree[0].name}</p>
                    <p className="text-sm text-muted-foreground">{topThree[0].score} pts</p>
                  </div>
                  <div className="w-28 h-40 bg-accent/10 border-2 border-accent rounded-t-lg mt-4"></div>
                </div>
              )}

              {/* 3rd Place */}
              {topThree[2] && (
                <div className="flex flex-col items-center">
                  <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mb-2">
                    {getRankIcon(3)}
                  </div>
                  <div className="text-center">
                    <p className="font-mono font-semibold">{topThree[2].name}</p>
                    <p className="text-sm text-muted-foreground">{topThree[2].score} pts</p>
                  </div>
                  <div className="w-24 h-24 bg-card border border-border rounded-t-lg mt-4"></div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Full Leaderboard */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="font-mono">Leaderboard</CardTitle>
            <CardDescription>Complete ranking of all players</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {results.map((player) => {
                const isCurrentPlayer = player.id === currentPlayerId
                return (
                  <div
                    key={player.id}
                    className={`flex items-center justify-between p-4 rounded-lg border ${isCurrentPlayer
                        ? "border-accent bg-accent/10"
                        : "border-border bg-card"
                      }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                        {player.rank <= 3 ? (
                          getRankIcon(player.rank)
                        ) : (
                          <span className="font-mono text-sm text-muted-foreground">
                            #{player.rank}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className={`font-mono ${isCurrentPlayer ? "font-semibold" : ""}`}>
                          {player.name}
                          {isCurrentPlayer && " (You)"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {player.correctAnswers} / {player.totalQuestions} correct
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-semibold">{player.score} pts</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Current Player Summary */}
        {currentPlayer && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="font-mono">Your Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-mono font-semibold">{currentPlayer.score}</p>
                  <p className="text-sm text-muted-foreground">Total Score</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-mono font-semibold">
                    {currentPlayer.correctAnswers} / {currentPlayer.totalQuestions}
                  </p>
                  <p className="text-sm text-muted-foreground">Correct Answers</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-mono font-semibold">#{currentPlayer.rank}</p>
                  <p className="text-sm text-muted-foreground">Rank</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1">
            <BookOpen className="w-4 h-4 mr-2" />
            Review Answers
          </Button>
          <Button variant="outline" className="flex-1">
            <Share2 className="w-4 h-4 mr-2" />
            Share Results
          </Button>
          <Link href="/challenges" className="flex-1">
            <Button className="w-full">
              Play Again
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
