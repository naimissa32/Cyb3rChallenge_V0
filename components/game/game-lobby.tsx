"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Copy, Check, Users, Play, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface GameLobbyProps {
  sessionId: string
}

interface Player {
  id: string
  name: string
  joinedAt: Date
}

// Mock data - replace with actual API/WebSocket
const MOCK_CHALLENGE = {
  id: "1",
  title: "AWS IAM Privilege Escalation",
  description: "Challenge sobre vulnerabilidades IAM en AWS y Okta",
  questionCount: 5,
}

const MOCK_PLAYERS: Player[] = [
  { id: "1", name: "Alice", joinedAt: new Date() },
  { id: "2", name: "Bob", joinedAt: new Date() },
]

export function GameLobby({ sessionId }: GameLobbyProps) {
  const router = useRouter()
  const [players, setPlayers] = useState<Player[]>(MOCK_PLAYERS)
  const [isHost, setIsHost] = useState(true) // TODO: Determine from session
  const [gameLink, setGameLink] = useState("")
  const [linkCopied, setLinkCopied] = useState(false)

  useEffect(() => {
    // TODO: Connect to WebSocket for real-time updates
    // TODO: Fetch challenge and session data
    const link = `${window.location.origin}/game/lobby/${sessionId}`
    setGameLink(link)
  }, [sessionId])

  const handleCopyLink = () => {
    navigator.clipboard.writeText(gameLink)
    setLinkCopied(true)
    setTimeout(() => setLinkCopied(false), 2000)
  }

  const handleStartGame = () => {
    // TODO: Emit start game event via WebSocket
    router.push(`/game/play/${sessionId}`)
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
          <h1 className="text-3xl font-semibold font-mono mb-2">Game Lobby</h1>
          <p className="text-sm text-muted-foreground">Waiting for players to join...</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Challenge Info */}
          <Card>
            <CardHeader>
              <CardTitle className="font-mono">Challenge</CardTitle>
              <CardDescription>{MOCK_CHALLENGE.title}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Questions:</span>
                  <span className="font-mono">{MOCK_CHALLENGE.questionCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Session ID:</span>
                  <span className="font-mono text-xs">{sessionId}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Share Link */}
          {isHost && (
            <Card>
              <CardHeader>
                <CardTitle className="font-mono">Share Game</CardTitle>
                <CardDescription>Send this link to players</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Input value={gameLink} readOnly className="font-mono text-xs" />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleCopyLink}
                    className="shrink-0"
                  >
                    {linkCopied ? (
                      <Check className="w-4 h-4 text-accent" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Players List */}
          <Card className="md:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="font-mono">Players</CardTitle>
                  <CardDescription>
                    {players.length} player{players.length !== 1 ? "s" : ""} joined
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Users className="w-4 h-4" />
                  <span className="text-sm">{players.length}</span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {players.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No players joined yet</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Share the game link to invite players
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {players.map((player) => (
                    <div
                      key={player.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-border"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center">
                          <span className="text-sm font-mono text-accent">
                            {player.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="font-mono">{player.name}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {player.joinedAt.toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Start Game Button (Host Only) */}
        {isHost && (
          <div className="mt-8 flex justify-center">
            <Button
              size="lg"
              onClick={handleStartGame}
              disabled={players.length === 0}
              className="px-8"
            >
              <Play className="w-5 h-5 mr-2" />
              Start Game
            </Button>
          </div>
        )}

        {/* Waiting Message (Non-Host) */}
        {!isHost && (
          <div className="mt-8 text-center">
            <p className="text-muted-foreground">Waiting for host to start the game...</p>
          </div>
        )}
      </div>
    </div>
  )
}
