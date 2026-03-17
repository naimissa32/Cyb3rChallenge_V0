---
name: new-component
description: Scaffold a new React component for Cyb3rChallenge following project conventions.
---

Scaffold a new React component for Cyb3rChallenge following project conventions.

Component name/description: $ARGUMENTS

Steps:
1. Determine the component domain from the name/description:
   - Challenge-related → `components/challenge/`
   - Game-related → `components/game/`
   - Landing page section → `components/`
   - Generic UI → `components/ui/` (only shadcn/ui components go here — don't add custom ones)

2. Create the file with kebab-case filename (e.g., `challenge-card.tsx`)

3. Use this exact structure:

```tsx
// "use client" only if this component uses hooks, event handlers, or browser APIs

// 1. React/Next.js imports
import type { ReactNode } from "react"

// 2. Third-party imports (if needed)

// 3. Internal imports (always @/ alias)
import { cn } from "@/lib/utils"
import type { Challenge } from "@/types/challenge"

// 4. Props interface
interface ComponentNameProps {
  // Define all props with explicit types
  // Boolean props use is/has/can prefix
}

// 5. Component (named export, never default export)
export function ComponentName({ prop1, prop2 }: ComponentNameProps) {
  // Hooks first
  // Handlers (handleXxx naming)
  // Effects
  // Return JSX
}
```

4. Apply the design system:
   - Dark theme: `bg-background`, `text-foreground`, `border-border`
   - Green accent sparingly: `text-green-500`, `bg-green-500/10`
   - Headings: `font-mono`
   - Cards: `rounded-lg border border-border bg-background/50 backdrop-blur-sm p-6`
   - Transitions: `transition-colors duration-200`
   - Mobile-first responsive

5. After creating, show the created file path and a brief description of what was created.

Do NOT create index files, barrel exports, or test files unless explicitly asked.
