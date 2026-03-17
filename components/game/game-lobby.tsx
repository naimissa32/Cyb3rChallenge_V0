"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Copy, Check, Users, Play, ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import type { ApiResponse, GameSessionResponse, GameSessionUpdate, JoinGameResponse } from "@/types/api"
import type { RealtimeChannel } from "@supabase/supabase-js"
import { logger, LogCategory } from "@/lib/utils/logger"

interface GameLobbyProps {
  sessionId: string
}

interface Player {
  id: string
  name: string
  score: number
  joinedAt: string
}

// Use GameSessionResponse from types/api.ts instead of local interface

export function GameLobby({ sessionId }: GameLobbyProps) {
  const router = useRouter()
  const [session, setSession] = useState<GameSessionResponse | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [isHost, setIsHost] = useState(false)
  const [gameLink, setGameLink] = useState("")
  const [linkCopied, setLinkCopied] = useState(false)
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [playerName, setPlayerName] = useState("")
  const [joining, setJoining] = useState(false)
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const sessionRef = useRef<GameSessionResponse | null>(null)
  const hasRedirectedToPlayRef = useRef(false)
  const supabase = createClient()

  useEffect(() => {
    sessionRef.current = session
  }, [session])

  // Fetch session function (defined before useEffect that uses it)
  const fetchSession = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/game/sessions/${sessionId}`)

      if (!response.ok) {
        // Handle 404 specifically - session not found
        if (response.status === 404) {
          logger.warn(LogCategory.API, 'session_not_found', 'Game session not found', {
            sessionId,
          })
          toast.error('Game session not found', {
            description: 'This game session may have expired or been deleted.',
            duration: 5000,
          })
          // Redirect to challenges page after a short delay
          setTimeout(() => {
            router.push('/challenges')
          }, 2000)
          return
        }
        throw new Error(`Failed to fetch session: ${response.statusText}`)
      }

      const data: ApiResponse<GameSessionResponse> = await response.json()

      if (data.success && data.data) {
        const sessionData = data.data
        setSession(sessionData)
        setPlayers(sessionData.players || [])

        // If game is already playing, redirect to gameplay
        if (sessionData.status === 'playing') {
          router.push(`/game/play/${sessionId}`)
          return
        }

        // If game is finished, redirect to results
        if (sessionData.status === 'finished') {
          toast.info('Game session has ended', {
            description: 'Redirecting to results...',
          })
          router.push(`/results/${sessionId}`)
          return
        }

        // Determine if current user is host
        if (supabase) {
          const { data: { user } } = await supabase.auth.getUser()
          setIsHost(user?.id === sessionData.hostId)
        }

        // Check if current user is already a player (for non-host users)
        if (!isHost && sessionData.players) {
          // Try to find player by checking localStorage or session
          const storedPlayerId = localStorage.getItem(`player_${sessionId}`)
          if (storedPlayerId) {
            const existingPlayer = sessionData.players.find((p: Player) => p.id === storedPlayerId)
            if (existingPlayer) {
              setCurrentPlayerId(existingPlayer.id)
              setPlayerName(existingPlayer.name)
            }
          }
        }

        // Set game link
        const link = `${window.location.origin}/game/lobby/${sessionId}`
        setGameLink(link)
      } else {
        throw new Error(data.success === false ? data.error.message : 'Failed to fetch session')
      }
    } catch (error) {
      logger.error(LogCategory.API, 'fetch_session_error', 'Error fetching session', {
        sessionId,
        error: error instanceof Error ? error : new Error(String(error)),
      })
      toast.error('Failed to load game session', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
      })
    } finally {
      setLoading(false)
    }
  }, [sessionId, supabase, isHost, router])

  // Fetch session data
  useEffect(() => {
    fetchSession()
  }, [fetchSession])

  // Polling fallback (guests): if Realtime misses "game started", guests still see start within ~2s
  useEffect(() => {
    if (!sessionId || isHost || session?.status !== 'lobby') return

    const poll = async () => {
      if (hasRedirectedToPlayRef.current) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      try {
        const res = await fetch(`/api/game/sessions/${sessionId}`)
        if (!res.ok) return
        const data: ApiResponse<GameSessionResponse> = await res.json()
        if (data.success && data.data?.status === 'playing') {
          hasRedirectedToPlayRef.current = true
          logger.info(LogCategory.REALTIME, 'game_started_poll', 'Game started (polling), redirecting', { sessionId })
          window.location.href = `/game/play/${sessionId}`
        }
      } catch {
        // ignore
      }
    }

    const interval = setInterval(poll, 2000)
    return () => clearInterval(interval)
  }, [sessionId, isHost, session?.status])

  // Polling fallback (host): refresh players list so new joins appear without manual refresh (Realtime may not fire if not enabled for `players` or RLS)
  useEffect(() => {
    if (!sessionId || !isHost || session?.status !== 'lobby') return

    const pollPlayers = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      try {
        const res = await fetch(`/api/game/sessions/${sessionId}`)
        if (!res.ok) return
        const data: ApiResponse<GameSessionResponse> = await res.json()
        if (data.success && data.data?.players) {
          setPlayers(data.data.players)
        }
      } catch {
        // ignore
      }
    }

    const interval = setInterval(pollPlayers, 2000)
    return () => clearInterval(interval)
  }, [sessionId, isHost, session?.status])

  // Setup Supabase Realtime subscriptions
  useEffect(() => {
    if (!supabase || !sessionId) {
      logger.warn(LogCategory.REALTIME, 'realtime_setup_skipped', 'Supabase client or sessionId missing', {
        sessionId: sessionId || 'missing',
      })
      return
    }

    // Don't setup Realtime if already in gameplay
    if (typeof window !== 'undefined' && window.location.pathname.includes('/game/play/')) {
      logger.info(LogCategory.REALTIME, 'realtime_setup_skipped', 'Already in gameplay, skipping Realtime setup', {
        sessionId,
      })
      return
    }

    logger.info(LogCategory.REALTIME, 'realtime_setup', 'Setting up Realtime subscription', {
      sessionId,
    })

    const channel = supabase
      .channel(`game-lobby:${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'players',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          logger.info(LogCategory.REALTIME, 'player_joined', 'Player joined via Realtime', {
            sessionId,
            data: {
              playerId: (payload.new as Player).id,
              playerName: (payload.new as Player).name,
            },
          })
          // Player joined
          const newPlayer = payload.new as Player
          setPlayers((prev) => {
            if (prev.find((p) => p.id === newPlayer.id)) {
              logger.debug(LogCategory.REALTIME, 'player_already_in_list', 'Player already in list, skipping', {
                sessionId,
                data: {
                  playerId: newPlayer.id,
                },
              })
              return prev
            }
            const updated = [...prev, newPlayer].sort((a, b) =>
              new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime()
            )
            logger.debug(LogCategory.REALTIME, 'players_list_updated', 'Updated players list', {
              sessionId,
              data: {
                playerCount: updated.length,
              },
            })
            return updated
          })
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'players',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          logger.info(LogCategory.REALTIME, 'player_left', 'Player left via Realtime', {
            sessionId,
            data: {
              playerId: payload.old.id,
            },
          })
          // Player left
          setPlayers((prev) => prev.filter((p) => p.id !== payload.old.id))
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'game_sessions',
          filter: `id=eq.${sessionId}`,
        },
        (payload) => {
          const updated = payload.new as GameSessionUpdate
          const currentStatus = sessionRef.current?.status
          logger.info(LogCategory.REALTIME, 'session_updated', 'Game session updated via Realtime', {
            sessionId,
            data: { newStatus: updated.status, currentStatus },
          })
          // Game started: sync state and redirect so guest sees gameplay without refreshing
          if (updated.status === 'playing' && currentStatus !== 'playing') {
            if (hasRedirectedToPlayRef.current) return
            hasRedirectedToPlayRef.current = true
            logger.info(LogCategory.REALTIME, 'game_started', 'Game started, redirecting to gameplay', {
              sessionId,
            })
            setSession((prev) => (prev ? { ...prev, status: 'playing' } : null))
            try {
              window.location.href = `/game/play/${sessionId}`
            } catch (error) {
              logger.error(LogCategory.REALTIME, 'redirect_failed', 'Failed to redirect using window.location', {
                sessionId,
                error: error instanceof Error ? error : new Error(String(error)),
              })
              router.push(`/game/play/${sessionId}`)
            }
          }
        }
      )
      .subscribe((status) => {
        logger.info(LogCategory.REALTIME, 'subscription_status', 'Realtime subscription status', {
          sessionId,
          data: {
            status,
          },
        })
        if (status === 'SUBSCRIBED') {
          logger.info(LogCategory.REALTIME, 'subscription_success', 'Successfully subscribed to Realtime channel', {
            sessionId,
          })
        } else if (status === 'CHANNEL_ERROR') {
          logger.error(LogCategory.REALTIME, 'subscription_error', 'Realtime channel error', {
            sessionId,
            error: new Error('Check Supabase dashboard for Realtime enablement'),
          })
          toast.error('Real-time connection error', {
            description: 'Make sure Realtime is enabled for the players and game_sessions tables in Supabase',
          })
        }
      })

    channelRef.current = channel

    return () => {
      logger.info(LogCategory.REALTIME, 'subscription_cleanup', 'Cleaning up Realtime subscription', {
        sessionId,
      })
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
      }
    }
  }, [supabase, sessionId, router])


  const copyToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text)
        return true
      }
    } catch (error) {
      // Fallback will be used
    }

    // Fallback for older browsers or non-secure contexts
    try {
      const input = document.createElement('input')
      input.value = text
      input.style.position = 'fixed'
      input.style.opacity = '0'
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      document.body.removeChild(input)
      return true
    } catch (fallbackError) {
      return false
    }
  }

  const handleCopyLink = async () => {
    try {
      const success = await copyToClipboard(gameLink)
      if (success) {
        setLinkCopied(true)
        toast.success('Link copied to clipboard')
        setTimeout(() => setLinkCopied(false), 2000)
      } else {
        throw new Error('Copy failed')
      }
    } catch (error) {
      logger.error(LogCategory.API, 'copy_link_error', 'Failed to copy link to clipboard', {
        error: error instanceof Error ? error : new Error(String(error)),
      })
      toast.error('Failed to copy link', {
        description: 'Please copy the URL manually: ' + gameLink,
      })
    }
  }

  const handleJoinGame = async () => {
    if (!playerName.trim()) {
      toast.error('Please enter your name')
      return
    }

    try {
      setJoining(true)
      const response = await fetch(`/api/game/sessions/${sessionId}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: playerName.trim(),
        }),
      })

      if (!response.ok) {
        const errorData: ApiResponse<null> = await response.json()
        throw new Error(errorData.success === false ? errorData.error.message : 'Failed to join game')
      }

      const data: ApiResponse<JoinGameResponse> = await response.json()

      if (data.success && data.data) {
        const player = data.data.player
        setCurrentPlayerId(player.id)
        // Store player ID in localStorage for persistence
        localStorage.setItem(`player_${sessionId}`, player.id)

        // Update players list immediately
        setPlayers(data.data.session.players || [])

        toast.success(`Welcome, ${player.name}!`, {
          description: 'You have joined the game',
        })
      } else {
        throw new Error('Failed to join game')
      }
    } catch (error) {
      logger.error(LogCategory.API, 'join_game_error', 'Error joining game', {
        sessionId,
        error: error instanceof Error ? error : new Error(String(error)),
      })
      toast.error('Failed to join game', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
      })
    } finally {
      setJoining(false)
    }
  }

  const handleStartGame = async () => {
    try {
      setStarting(true)
      const response = await fetch(`/api/game/sessions/${sessionId}/start`, {
        method: 'POST',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Failed to start game')
      }

      const data: ApiResponse<any> = await response.json()

      // Save host player ID if provided
      if (data.success && data.data?.hostPlayer?.id) {
        localStorage.setItem(`player_${sessionId}`, data.data.hostPlayer.id)
        logger.info(LogCategory.API, 'host_player_saved', 'Saved host player ID to localStorage', {
          sessionId,
          data: {
            playerId: data.data.hostPlayer.id,
          },
        })
      } else {
        logger.warn(LogCategory.API, 'host_player_missing', 'Host playerId not found in start response', {
          sessionId,
          data: {
            hasData: data.success,
            hasHostPlayer: !!(data.success && data.data?.hostPlayer),
          },
        })
      }

      // Redirect to gameplay (Realtime subscription will also trigger redirect)
      router.push(`/game/play/${sessionId}`)
    } catch (error) {
      logger.error(LogCategory.API, 'start_game_error', 'Error starting game', {
        sessionId,
        error: error instanceof Error ? error : new Error(String(error)),
      })
      toast.error('Failed to start game', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
      })
      setStarting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">Game session not found</p>
            <Link href="/challenges">
              <Button variant="outline" className="mt-4">
                Back to Challenges
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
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
              <CardDescription>{session.challenge.title}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Questions:</span>
                  <span className="font-mono">{session.challenge.questions?.length ?? 0}</span>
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
                        {new Date(player.joinedAt).toLocaleTimeString()}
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
              disabled={players.length === 0 || starting || session.status !== 'lobby'}
              className="px-8"
            >
              {starting ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Starting...
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 mr-2" />
                  Start Game
                </>
              )}
            </Button>
          </div>
        )}

        {/* Join Game Form (Non-Host, Not Joined) */}
        {!isHost && !currentPlayerId && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="font-mono">Join Game</CardTitle>
              <CardDescription>Enter your name to join this game session</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Input
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter your name"
                  maxLength={50}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !joining) {
                      handleJoinGame()
                    }
                  }}
                  disabled={joining}
                  className="flex-1"
                />
                <Button
                  onClick={handleJoinGame}
                  disabled={joining || !playerName.trim()}
                >
                  {joining ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Joining...
                    </>
                  ) : (
                    'Join Game'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Waiting Message (Non-Host, Already Joined) */}
        {!isHost && currentPlayerId && (
          <div className="mt-8 text-center">
            <p className="text-muted-foreground">Waiting for host to start the game...</p>
            <p className="text-sm text-muted-foreground mt-2">
              You are joined as: <span className="font-mono text-accent">{playerName}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
