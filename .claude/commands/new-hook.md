Scaffold a custom React hook for Cyb3rChallenge following project conventions.

Hook name/description: $ARGUMENTS

Steps:

1. **Determine the hook category** from the description:
   - Data fetching hook → name like `use-challenge.ts`, `use-game-session.ts`
   - UI/interaction hook → name like `use-countdown.ts`, `use-clipboard.ts`
   - Real-time subscription hook → name like `use-realtime-session.ts`
   - Form hook → handled by react-hook-form, don't create a custom one

2. **Create the file** in `hooks/use-<name>.ts` (kebab-case, always `use-` prefix)

3. **Use the correct template** based on the hook type:

**Data fetching hook:**
```typescript
// hooks/use-challenge.ts
"use client"

import { useState, useEffect, useCallback } from "react"
import type { Challenge } from "@/types/challenge"
import type { ApiResponse } from "@/types/api"

interface UseChallengeReturn {
  data: Challenge | null
  isLoading: boolean
  error: string | null
  refetch: () => void
}

export function useChallenge(id: string): UseChallengeReturn {
  const [data, setData] = useState<Challenge | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const res = await fetch(`/api/challenges/${id}`)
      const json: ApiResponse<Challenge> = await res.json()

      if (!json.success) {
        setError(json.error.message)
        return
      }

      setData(json.data)
    } catch {
      setError("Failed to fetch challenge")
    } finally {
      setIsLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, isLoading, error, refetch: fetchData }
}
```

**Supabase Realtime subscription hook:**
```typescript
// hooks/use-realtime-session.ts
"use client"

import { useState, useEffect } from "react"
import { createClient } from "@supabase/supabase-js"
import type { GameSession } from "@/types/game"

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

interface UseRealtimeSessionReturn {
  session: GameSession | null
  isConnected: boolean
}

export function useRealtimeSession(sessionId: string, initial: GameSession): UseRealtimeSessionReturn {
  const [session, setSession] = useState<GameSession>(initial)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    const channel = supabase
      .channel(`game-session-${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "GameSession",
          filter: `id=eq.${sessionId}`,
        },
        (payload) => {
          setSession(payload.new as GameSession)
        }
      )
      .subscribe((status) => {
        setIsConnected(status === "SUBSCRIBED")
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [sessionId])

  return { session, isConnected }
}
```

**UI/interaction hook:**
```typescript
// hooks/use-countdown.ts
"use client"

import { useState, useEffect, useRef } from "react"

interface UseCountdownReturn {
  seconds: number
  isRunning: boolean
  isExpired: boolean
  start: () => void
  pause: () => void
  reset: (newSeconds?: number) => void
}

export function useCountdown(initialSeconds: number): UseCountdownReturn {
  const [seconds, setSeconds] = useState(initialSeconds)
  const [isRunning, setIsRunning] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!isRunning) return

    intervalRef.current = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          setIsRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [isRunning])

  return {
    seconds,
    isRunning,
    isExpired: seconds === 0,
    start: () => setIsRunning(true),
    pause: () => setIsRunning(false),
    reset: (newSeconds = initialSeconds) => {
      setIsRunning(false)
      setSeconds(newSeconds)
    },
  }
}
```

4. **Rules to enforce:**
   - Always add `"use client"` (hooks are client-only)
   - Return interface always defined with explicit `UseXxxReturn` type
   - Return an object (not an array) unless it's a simple [value, setter] pair
   - Boolean return values use `is/has/can` prefix
   - Always clean up: intervals, timeouts, subscriptions in `useEffect` return
   - No `any` types — all state and returns fully typed
   - `useCallback` wraps async functions used in `useEffect` dependency arrays
   - Data fetching hooks accept `ApiResponse<T>` from fetch calls

5. After creating, show the file path and a usage example.
