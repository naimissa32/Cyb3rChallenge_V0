---
name: build-warroom-ui
description: Build game and challenge UI components following the war-room cyberpunk aesthetic, layout patterns, and state management.
---

# Build War Room UI

## Instructions

1. Identify the component domain:
   - **Challenge creation** → `components/challenge/` (chat interface, preview, generation steps)
   - **Game lobby** → `components/game/game-lobby.tsx`
   - **Active gameplay** → `components/game/gameplay-view.tsx`
   - **Results** → `components/game/results-view.tsx`
   - **Landing/marketing** → `components/` root (hero, features, pricing, etc.)

2. Follow the component file structure:

```typescript
"use client"

// React/Next.js
import { useState, useEffect } from "react"

// Third-party
import { toast } from "sonner"

// Internal — shadcn components
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

// Internal — hooks, utils
import { useGameSync } from "@/hooks/use-game-sync"
import { cn } from "@/lib/utils"

// Types
import type { GameSessionResponse } from "@/types/api"

interface ComponentNameProps {
  sessionId: string
  isHost: boolean
}

export function ComponentName({ sessionId, isHost }: ComponentNameProps) {
  // hooks → handlers → effects → return
}
```

3. Apply the war-room visual language:
   - Background: `bg-background` (oklch 0.09 — near-black)
   - Cards: `bg-card border-border` with optional `backdrop-blur-sm`
   - Accent: `text-green-500`, `bg-green-500/10`, `border-green-500/20` — sparingly
   - Typography: `font-mono` for headings, technical content, and code
   - No decorative elements, no heavy shadows
   - Animations: only `transition-colors duration-200` or similar subtle effects

4. Game layout pattern (gameplay-view):
   ```
   ┌──────────────────────────────────────────┐
   │  HUD: Timer │ Question X/N │ Score       │
   ├──────────────────────────────────────────┤
   │                                          │
   │  Question text (scenario context)        │
   │                                          │
   │  ┌─────────────────────────────────────┐ │
   │  │ Answer options (MCQ) or input       │ │
   │  │ (open-ended)                        │ │
   │  └─────────────────────────────────────┘ │
   │                                          │
   │  Player status bar / leaderboard mini    │
   └──────────────────────────────────────────┘
   ```

5. Narrative tone for UI copy:
   - Second person: "Tu objetivo es...", "Detectamos actividad sospechosa..."
   - Urgent, technical, immersive — real operation, not academic exercise
   - Use terminal-style formatting for technical details

6. State management for game components:
   - Use `useGameSync(sessionId)` hook for real-time state
   - Hook provides: `session`, `players`, `currentQuestion`, `status`, `answeredCount`, `isHost`, `playerId`
   - Use `useGameTimer()` for countdown display
   - Use `useGameActions()` for host controls (advance, reveal, end)

7. Responsive: mobile-first with `sm:`, `md:`, `lg:`, `xl:` breakpoints.

## Key Rules

- Never import from `@/components/ui/` to modify — only import to use
- No `console.log` — use `toast.success()` / `toast.error()` for user feedback
- Separate data fetching from presentation — hooks fetch, components render
- Green-500 is the only accent color — no red, blue, yellow for branding
- `font-mono` on all headings and technical/code content
- Cards: `p-6` minimum padding

## Examples

- "Build a new scoreboard component for the results page"
- "Add a countdown timer to the gameplay view"
- "Create a challenge preview card for the library page"
- "Build the lobby waiting room with player list"
