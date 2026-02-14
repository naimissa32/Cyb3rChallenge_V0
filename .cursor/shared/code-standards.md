# Code Standards - Cyb3rChallenge

## TypeScript Standards

### Strict Mode
- Always use TypeScript strict mode
- No `any` types (use `unknown` if type is truly unknown)
- Proper type definitions for all functions and components
- Use type inference where appropriate

### Type Definitions
```tsx
// Good: Explicit types for props
interface ChallengeCardProps {
  challenge: Challenge
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

// Good: Inferred return type
function calculateScore(answers: Answer[]): number {
  return answers.filter(a => a.correct).length * 100
}
```

## React/Next.js Patterns

### Component Structure
```tsx
// 1. Imports (external, then internal)
import { useState } from "react"
import { Button } from "@/components/ui/button"

// 2. Types/Interfaces
interface ComponentProps {
  // ...
}

// 3. Component
export function ComponentName({ prop }: ComponentProps) {
  // 4. Hooks
  const [state, setState] = useState()
  
  // 5. Handlers
  const handleClick = () => {
    // ...
  }
  
  // 6. Effects
  useEffect(() => {
    // ...
  }, [])
  
  // 7. Render
  return (
    // JSX
  )
}
```

### Naming Conventions
- **Components**: PascalCase (`ChallengeCard`, `GameLobby`)
- **Files**: kebab-case (`challenge-card.tsx`, `game-lobby.tsx`)
- **Functions**: camelCase (`handleSubmit`, `calculateScore`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_CHALLENGES`, `API_BASE_URL`)
- **Types/Interfaces**: PascalCase (`Challenge`, `GameSession`)

### File Organization
```
components/
  challenge/
    challenge-card.tsx
    challenge-preview.tsx
  game/
    game-lobby.tsx
    game-play.tsx
  shared/
    loading-spinner.tsx
```

## Code Style

### Formatting
- Use 2 spaces for indentation
- Trailing commas in multi-line objects/arrays
- Single quotes for strings (or double, but be consistent)
- Semicolons optional (but be consistent)

### Imports
```tsx
// 1. React/Next.js
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"

// 2. Third-party libraries
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

// 3. Internal components (absolute imports with @/)
import { ChallengeCard } from "@/components/challenge/challenge-card"

// 4. Types
import type { Challenge } from "@/types/challenge"
```

### Comments
- Use comments to explain **why**, not **what**
- JSDoc comments for exported functions
- Remove commented-out code before committing

```tsx
// Good: Explains why
// Using setTimeout to debounce API calls and reduce server load
const debouncedSearch = setTimeout(() => {
  searchAPI(query)
}, 300)

// Bad: Explains what (code is self-explanatory)
// Set the state to true
setIsOpen(true)
```

## Component Best Practices

### Props
- Use explicit prop types/interfaces
- Destructure props in function signature
- Use default props or default parameters
- Keep props minimal (use composition over configuration)

### State Management
- Use `useState` for local component state
- Use `useContext` for shared state (sparingly)
- Lift state up when needed
- Avoid prop drilling (use context if >2 levels)

### Effects
- Always include dependencies in dependency array
- Clean up subscriptions/timeouts in cleanup function
- Use `useEffect` for side effects only
- Consider `useMemo`/`useCallback` for expensive operations

### Performance
- Use `React.memo` for expensive components
- Use `useMemo` for expensive calculations
- Use `useCallback` for stable function references
- Lazy load heavy components with `next/dynamic`

## Error Handling

### Try-Catch Blocks
```tsx
async function fetchChallenge(id: string) {
  try {
    const response = await fetch(`/api/challenges/${id}`)
    if (!response.ok) {
      throw new Error(`Failed to fetch: ${response.statusText}`)
    }
    return await response.json()
  } catch (error) {
    console.error('Error fetching challenge:', error)
    // Show user-friendly error message
    toast.error('Failed to load challenge')
    throw error
  }
}
```

### Error Boundaries
- Use error boundaries for page-level error handling
- Provide fallback UI for errors
- Log errors for debugging

## Testing Considerations

### Testable Code
- Pure functions where possible
- Separate business logic from UI
- Use dependency injection for API calls
- Keep components focused and small

### Test Structure (Future)
```tsx
describe('ChallengeCard', () => {
  it('renders challenge title', () => {
    // ...
  })
  
  it('calls onEdit when edit button clicked', () => {
    // ...
  })
})
```

## Accessibility

### Semantic HTML
- Use proper HTML elements (`<button>`, `<nav>`, `<main>`)
- Use ARIA labels when needed
- Ensure proper heading hierarchy

### Keyboard Navigation
- All interactive elements keyboard accessible
- Logical tab order
- Clear focus indicators

## File Structure

### Page Files
```tsx
// app/create-challenge/page.tsx
import { Metadata } from "next"
import { ChallengeCreator } from "@/components/challenge/challenge-creator"

export const metadata: Metadata = {
  title: "Create Challenge - Cyb3rChallenge",
  description: "Create a new cybersecurity challenge"
}

export default function CreateChallengePage() {
  return <ChallengeCreator />
}
```

### Component Files
```tsx
// components/challenge/challenge-card.tsx
"use client"

import { Challenge } from "@/types/challenge"

interface ChallengeCardProps {
  challenge: Challenge
}

export function ChallengeCard({ challenge }: ChallengeCardProps) {
  // Component implementation
}
```

## Git Conventions

### Commit Messages
- Use conventional commits format
- Be descriptive and concise
- Reference issue numbers if applicable

```
feat: add challenge creation page
fix: resolve chat input focus issue
refactor: extract challenge card component
style: update button hover states
docs: add agent structure documentation
```

## Code Review Checklist

Before submitting code:
- [ ] TypeScript compiles without errors
- [ ] No console.logs or debug code
- [ ] Follows naming conventions
- [ ] Proper error handling
- [ ] Accessible (keyboard, screen reader)
- [ ] Responsive (mobile tested)
- [ ] Consistent with existing code style
- [ ] No unnecessary dependencies
