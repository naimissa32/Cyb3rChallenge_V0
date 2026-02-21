---
name: manage-game-session
description: Implement or modify the multiplayer game session lifecycle — lobby, playing, reveal, finished — with Supabase Realtime sync.
---

# Manage Game Session

## Instructions

1. Understand the game session state machine:

```
lobby → playing → reveal ↔ playing → finished
                    └──────────────────────┘
```

   Valid transitions (from `lib/game/constants.ts`):
   - `lobby` → `start` → `playing`
   - `playing` → `to_reveal` → `reveal`
   - `reveal` → `to_next_question` → `playing`
   - `reveal` → `to_finished` → `finished`

2. State transition API routes:
   - `POST /api/game/sessions` → Create session (status: `lobby`)
   - `POST /api/game/sessions/[id]/join` → Add player to session
   - `POST /api/game/sessions/[id]/start` → Transition `lobby` → `playing`
   - `POST /api/game/sessions/[id]/answer` → Submit answer + validate + score
   - `POST /api/game/sessions/[id]/advance` → Generic state advance (uses `AdvanceAction`)
   - `POST /api/game/sessions/[id]/reveal` → Transition `playing` → `reveal`
   - `POST /api/game/sessions/[id]/next-question` → Transition `reveal` → `playing`
   - `GET /api/game/sessions/[id]/results` → Final scores and stats

3. Answer submission flow:
   ```
   Player submits answer
     → API validates with answer-validator.ts
       - Multiple-choice: direct index comparison
       - Open-ended: regex, keywords, fuzzy matching, CLI command validation
     → scoring-service.ts calculates points (tier-based speed bonus)
       - 0–20% timer: 150pts | 20–50%: 120pts | 50–80%: 100pts | 80–100%: 80pts
       - Critical decisions: x2 multiplier
     → Create Response record (unique: sessionId + playerId + questionId)
     → Atomic score increment on Player
   ```

4. Supabase Realtime sync (client-side via `useGameSync` hook):
   - Single channel per session: `game-sync:{sessionId}`
   - Subscriptions:
     - `game_sessions` UPDATE → status, currentQuestion changes
     - `players` INSERT/UPDATE/DELETE → joins, score updates
     - `responses` INSERT → answer submissions
   - Fallback poll at `FALLBACK_POLL_INTERVAL_MS` (10s) for reconnection recovery
   - Full session refetch on each realtime event for data consistency

5. Timer management:
   - Server-authoritative: `currentQuestionStartedAt` in GameSession
   - Client-side: `useGameTimer()` hook reads `currentQuestionStartedAt` and counts down
   - Durations from `lib/game/constants.ts`:
     - Multiple-choice: 30s
     - Open-ended: 60s
     - Critical: halved via `CRITICAL_DIVIDER`
   - Auto-advance: after all players answered, `AUTO_ADVANCE_DELAY_MS` (1s) before host auto-advances

6. When adding a new game feature:
   - Update state machine in `lib/game/constants.ts` if adding states/transitions
   - Add API route in `app/api/game/sessions/[id]/{action}/route.ts`
   - Update `useGameSync` hook if new realtime events needed
   - Update `GameSessionResponse` type in `types/api.ts`

## Key Rules

- Always validate state transitions using `VALID_TRANSITIONS` map — reject invalid transitions
- Timer is server-authoritative — never trust client timestamps for scoring
- `Response` has a unique constraint on `(sessionId, playerId, questionId)` — handle duplicates gracefully
- Score updates use atomic `{ increment: points }` in Prisma — never read-then-write
- Host actions (start, advance, reveal) require host identity check
- Use `closeAllSessionsForChallenge()` from `game-session-service.ts` when a challenge is deleted
- `endReason` field tracks why a session ended (e.g., `"host_left"`)

## Examples

- "Add a pause/resume feature to game sessions"
- "Implement host disconnect detection and session cleanup"
- "Add a spectator mode that doesn't count toward scores"
- "Modify scoring to include streak bonuses"
