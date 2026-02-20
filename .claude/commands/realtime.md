Scaffold a Supabase Realtime subscription for Cyb3rChallenge.

Subscription target: $ARGUMENTS

This command creates or audits Supabase Realtime patterns for game session sync.
The project uses Supabase Realtime (PostgreSQL change listeners) — NOT Socket.io.

---

## What to build based on arguments:

**If "session [sessionId]" or "game-session"** — subscribe to a game session:

Creates `hooks/use-realtime-session.ts`:

```typescript
"use client"

import { useState, useEffect } from "react"
import { createClient } from "@supabase/supabase-js"
import type { GameSession } from "@/types/game"

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

type RealtimeStatus = "connecting" | "connected" | "error" | "disconnected"

interface UseRealtimeSessionReturn {
  session: GameSession
  status: RealtimeStatus
}

export function useRealtimeSession(
  sessionId: string,
  initialSession: GameSession
): UseRealtimeSessionReturn {
  const [session, setSession] = useState<GameSession>(initialSession)
  const [status, setStatus] = useState<RealtimeStatus>("connecting")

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
        if (status === "SUBSCRIBED") setStatus("connected")
        else if (status === "CHANNEL_ERROR") setStatus("error")
        else if (status === "TIMED_OUT") setStatus("error")
        else if (status === "CLOSED") setStatus("disconnected")
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [sessionId])

  return { session, status }
}
```

**If "players [sessionId]"** — subscribe to player list changes:

Creates `hooks/use-realtime-players.ts`:

```typescript
"use client"

import { useState, useEffect } from "react"
import { createClient } from "@supabase/supabase-js"
import type { Player } from "@/types/game"

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

interface UseRealtimePlayersReturn {
  players: Player[]
  isConnected: boolean
}

export function useRealtimePlayers(
  sessionId: string,
  initialPlayers: Player[]
): UseRealtimePlayersReturn {
  const [players, setPlayers] = useState<Player[]>(initialPlayers)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    const channel = supabase
      .channel(`players-${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "*", // INSERT (join) + UPDATE (score)
          schema: "public",
          table: "Player",
          filter: `sessionId=eq.${sessionId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setPlayers((prev) => [...prev, payload.new as Player])
          } else if (payload.eventType === "UPDATE") {
            setPlayers((prev) =>
              prev.map((p) =>
                p.id === payload.new.id ? (payload.new as Player) : p
              )
            )
          }
        }
      )
      .subscribe((status) => {
        setIsConnected(status === "SUBSCRIBED")
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [sessionId])

  return { players, isConnected }
}
```

**If "audit"** — audit existing Realtime usage in the codebase:

Scan all files in `hooks/`, `components/game/`, and `app/game/` for:

1. **Memory leak check**: Every `supabase.channel()` call must have a matching `supabase.removeChannel()` in a cleanup function
2. **Filter check**: Every subscription must have a `filter` narrowing to a specific row (e.g., `id=eq.${id}`)
3. **Status handling**: `.subscribe()` should handle `CHANNEL_ERROR` and `TIMED_OUT` status
4. **Dependency arrays**: `sessionId` or other subscription params must be in `useEffect` deps
5. **Client singleton**: The Supabase client should not be re-created per render

Report findings with file:line references and the correct pattern.

---

## Realtime Rules (always enforce)

1. **Always scope with `filter`** — never subscribe to a full table
2. **Always cleanup** — `supabase.removeChannel(channel)` in `useEffect` return
3. **Always handle status** — at minimum distinguish `SUBSCRIBED` from `CHANNEL_ERROR`
4. **Channel name must be unique** — include the entity type + ID: `game-session-${sessionId}`
5. **Use optimistic updates** alongside Realtime — don't wait for the broadcast to update local UI
6. **Pass `initialData`** from Server Components — don't show empty state while Realtime connects

## Usage in components:

```tsx
// In a Server Component (page.tsx):
const session = await getGameSession(sessionId) // fetch initial data server-side

// Pass to client component:
<GameplayView initialSession={session} sessionId={sessionId} />

// In the Client Component:
const { session, status } = useRealtimeSession(sessionId, initialSession)
```
