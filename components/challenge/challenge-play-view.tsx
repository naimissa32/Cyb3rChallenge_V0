"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Play, Users, Clock, AlertCircle } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import type { Challenge } from "@/types/challenge"

interface ChallengePlayViewProps {
  challengeId: string
  challenge: {
    id: string
    title: string
    scenario: string
    status: string
    questions: Array<{
      id: string
      text: string
      type: string
      options?: Array<{ id: string; text: string }>
    }>
  }
}

/**
 * ChallengePlayView Component
 * 
 * Public view for playing a challenge. Users can:
 * - View challenge details
 * - Start a game session
 * - Join an existing game session (future)
 */
export function ChallengePlayView({ challengeId, challenge }: ChallengePlayViewProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const handleStartGame = async () => {
    try {
      setLoading(true)

      // Create game session
      const response = await fetch('/api/game/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          challengeId: challengeId,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Failed to create game session')
      }

      const data = await response.json()

      if (data.success && data.data) {
        const sessionId = data.data.session?.id
        if (!sessionId) {
          throw new Error('Session ID not returned from server')
        }

        // Start the session immediately (solo play — skip lobby)
        const startResponse = await fetch(`/api/game/sessions/${sessionId}/start`, {
          method: 'POST',
        })

        if (!startResponse.ok) {
          const errorData = await startResponse.json()
          throw new Error(errorData.error?.message || 'Failed to start game session')
        }

        const startData = await startResponse.json()

        if (startData.success && startData.data?.hostPlayer) {
          localStorage.setItem(`player_${sessionId}`, startData.data.hostPlayer.id)
        }

        // Go directly to gameplay (no lobby)
        router.push(`/game/play/${sessionId}`)
      } else {
        throw new Error('Failed to create game session')
      }
    } catch (error) {
      console.error('Error creating game session:', error)
      toast.error('Failed to start game', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
      })
      setLoading(false)
    }
  }

  const questionCount = challenge.questions?.length || 0

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <Link href="/">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
        </Link>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h1 className="text-3xl font-semibold font-mono mb-2">{challenge.title}</h1>
            <p className="text-sm text-muted-foreground">
              {questionCount} question{questionCount !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </div>

      {/* Challenge Info Card */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="font-mono">Challenge Overview</CardTitle>
          <CardDescription>
            Test your cybersecurity knowledge with this interactive challenge
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Scenario */}
          <div>
            <h3 className="text-sm font-semibold mb-2">Scenario</h3>
            <p className="text-muted-foreground leading-relaxed">{challenge.scenario}</p>
          </div>

          {/* Challenge Stats */}
          <div className="grid grid-cols-2 gap-4 pt-4 border-t">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Questions</p>
                <p className="text-xs text-muted-foreground">{questionCount} total</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Estimated Time</p>
                <p className="text-xs text-muted-foreground">
                  {Math.ceil(questionCount * 2)} minutes
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status Warning (if draft) */}
      {challenge.status !== "published" && (
        <Card className="mb-8 border-amber-500/50 bg-amber-500/10">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                  Draft Challenge
                </p>
                <p className="text-xs text-amber-600 dark:text-amber-500 mt-1">
                  This challenge is still in draft mode. It may not be fully tested.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex gap-4">
        <Button
          onClick={handleStartGame}
          disabled={loading}
          size="lg"
          className="flex-1"
        >
          <Play className="w-5 h-5 mr-2" />
          {loading ? "Starting..." : "Start Challenge"}
        </Button>
      </div>

      {/* Instructions */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-lg font-mono">How to Play</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
            <li>Click "Start Challenge" to begin</li>
            <li>Read each scenario and question carefully</li>
            <li>Select your answer or enter your response</li>
            <li>Review explanations after each question</li>
            <li>See your final score and ranking at the end</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}
