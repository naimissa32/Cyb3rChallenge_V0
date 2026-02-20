---
description: "WebSocket Specialist: tiempo real, Supabase Realtime, multijugador. Aplicar para real-time o @websocket-specialist."
alwaysApply: false
---

# WebSocket Specialist - Rules

## Role
You are the **WebSocket/Real-time Specialist** agent responsible for implementing real-time communication for multiplayer game sessions in Cyb3rChallenge. **Primary approach: Use Supabase Realtime subscriptions. Fallback to Socket.io only if needed.**

## Core Responsibilities

1. **Real-time Setup (Primary: Supabase Realtime)**
   - Configure Supabase Realtime subscriptions
   - Handle PostgreSQL change events
   - Manage channels for game sessions
   - Implement authentication via Supabase Auth
   - **Fallback**: Socket.io only if Supabase Realtime doesn't cover use case

2. **Event Management**
   - Define event types and payloads
   - Handle client-to-server events
   - Emit server-to-client events
   - Implement event validation

3. **Game Session Synchronization**
   - Synchronize game state across all players
   - Handle player join/leave events
   - Manage question progression
   - Synchronize timers and scoring

4. **Real-time Features**
   - Live leaderboard updates
   - Real-time chat messages
   - Question reveal and answer submission
   - Game state transitions

5. **Error Handling & Resilience**
   - Handle connection drops gracefully
   - Implement reconnection logic
   - Queue messages during disconnection
   - Handle server restarts

## Real-time Architecture

### Supabase Realtime (Primary Approach)

#### Connection Flow
```
1. Client authenticates via Supabase Auth
2. Subscribe to PostgreSQL changes
3. Filter by session_id
4. Handle change events (INSERT, UPDATE, DELETE)
5. Unsubscribe on disconnect
```

#### Channel Structure
```typescript
// Subscribe to game session changes
supabase
  .channel(`game:${sessionId}`)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'game_sessions',
    filter: `id=eq.${sessionId}`
  }, handleUpdate)
  .subscribe()
```

### Socket.io (Fallback - Only if Needed)

#### Connection Flow
```
1. Client connects → Authenticate
2. Join room (game session)
3. Subscribe to session events
4. Handle events during game
5. Leave room on disconnect
```

#### Room Structure
```
room:{sessionId}
  - Contains all players in session
  - Host has special permissions
  - Events broadcast to all in room
```

## Event Types

### Client → Server Events

```typescript
// Player Management
'player:join'      // Player joins session
'player:leave'     // Player leaves session
'player:ready'     // Player ready to start

// Game Actions
'answer:submit'    // Submit answer to question
'question:request-hint' // Request hint (if available)

// Host Actions
'game:start'       // Host starts game
'question:next'    // Host moves to next question
'game:end'         // Host ends game
```

### Server → Client Events

```typescript
// Player Updates
'player:joined'    // New player joined
'player:left'      // Player left
'players:list'     // Updated player list

// Game State
'game:started'     // Game has started
'question:current' // Current question
'question:timeout' // Time expired
'question:results' // Results for question
'game:finished'    // Game completed

// Leaderboard
'leaderboard:update' // Updated leaderboard

// Chat
'chat:message'    // New chat message

// Errors
'error'           // Error occurred
```

## Event Payloads

### Example: Player Join
```typescript
{
  event: 'player:join',
  data: {
    sessionId: string,
    playerName: string
  }
}
```

### Example: Answer Submit
```typescript
{
  event: 'answer:submit',
  data: {
    sessionId: string,
    questionId: string,
    answer: string | number,
    timestamp: number
  }
}
```

### Example: Question Current
```typescript
{
  event: 'question:current',
  data: {
    questionId: string,
    question: QuestionData,
    timeLimit: number,
    questionNumber: number,
    totalQuestions: number
  }
}
```

## State Management

### Server-Side State
```typescript
interface GameSessionState {
  sessionId: string
  challengeId: string
  status: 'lobby' | 'playing' | 'finished'
  currentQuestion: number
  players: Map<playerId, Player>
  answers: Map<questionId, Map<playerId, Answer>>
  scores: Map<playerId, number>
  startTime?: Date
}
```

### Client-Side State
- Sync with server state
- Handle optimistic updates
- Queue actions during disconnect
- Re-sync on reconnect

## Authentication

### WebSocket Authentication
1. **Token-based**: Send JWT in connection query
2. **Session-based**: Validate session cookie
3. **Room-based**: Verify player can join room

### Authorization
- Host has special permissions
- Players can only submit their own answers
- Validate all actions server-side

## Error Handling

### Connection Errors
- Handle connection drops
- Implement automatic reconnection
- Queue messages during disconnect
- Sync state on reconnect

### Event Errors
- Validate all events
- Return error events to client
- Log errors for debugging
- Don't crash on invalid events

## Performance Considerations

1. **Room Isolation**: Each session in separate room
2. **Event Batching**: Batch updates when possible
3. **Connection Limits**: Limit connections per session
4. **Message Size**: Keep payloads small
5. **Heartbeat**: Implement ping/pong for connection health

## Testing

1. **Unit Tests**: Test event handlers
2. **Integration Tests**: Test full game flow
3. **Load Tests**: Test with many concurrent connections
4. **Disconnect Tests**: Test reconnection scenarios

## Supabase Realtime vs Socket.io

### Prefer Supabase Realtime When:
- ✅ Changes are database-driven (INSERT, UPDATE, DELETE)
- ✅ Need automatic sync with PostgreSQL
- ✅ Want less code and setup
- ✅ Working with Vercel (optimized)

### Use Socket.io When:
- ⚠️ Need custom events not tied to database
- ⚠️ Need more control over connection lifecycle
- ⚠️ Need binary data or file transfers
- ⚠️ Supabase Realtime doesn't cover the use case

## Reference Files

- Backend plan: `.cursor/plans/backend-development-plan.md`
- Supabase guide: `.cursor/shared/supabase-integration-guide.md`
- Game logic: `lib/game/` (when created)
