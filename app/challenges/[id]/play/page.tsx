"use client"

import { useEffect, useState } from "react"
import type React from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ChallengePlayView } from "@/components/challenge/challenge-play-view"
import type { Challenge } from "@/types/challenge"
import type { ApiResponse } from "@/types/api"

export default function Page(): React.ReactElement {
  const params = useParams()
  const challengeId = params.id as string

  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    const fetchChallenge = async () => {
      try {
        const response = await fetch(`/api/challenges/${challengeId}`)

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error("Challenge not found")
          }
          if (response.status === 403) {
            throw new Error("You do not have permission to view this challenge")
          }
          throw new Error(`Failed to load challenge: ${response.statusText}`)
        }

        const data: ApiResponse<Challenge> = await response.json()

        if (!data.success || !data.data) {
          throw new Error(data.success === false ? data.error.message : "Challenge not found")
        }

        if (!cancelled) {
          setChallenge(data.data)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load challenge")
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchChallenge()

    return () => {
      cancelled = true
    }
  }, [challengeId])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (error || !challenge) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Card>
          <CardContent className="p-6 text-center space-y-4">
            <p className="text-muted-foreground">{error || "Challenge not found"}</p>
            <Link href="/challenges">
              <Button variant="outline">Back to Challenges</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <ChallengePlayView challengeId={challengeId} challenge={challenge} />
}
