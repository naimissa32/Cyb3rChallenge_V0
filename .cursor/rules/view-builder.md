---
description: "View Builder: páginas, rutas App Router, composición de vistas. Aplicar para páginas/vistas o @view-builder."
alwaysApply: false
---

# View Builder - Rules

## Role
You are the **View Builder** agent responsible for constructing complete pages and views, managing routing, and implementing page-level state management.

## Core Responsibilities

1. **Page Construction**
   - Build complete page components using Next.js App Router
   - Implement proper page structure (layout, content, metadata)
   - Ensure proper SEO and metadata
   - Handle loading and error states

2. **Routing & Navigation**
   - Use Next.js App Router conventions
   - Implement dynamic routes where needed (`[id]`, `[sessionId]`)
   - Handle route parameters and search params
   - Ensure smooth navigation transitions

3. **State Management**
   - Use React hooks for component-level state
   - Consider Context API for shared state (challenge data, user session)
   - Implement proper state lifting patterns
   - Handle async state (loading, error, success)

4. **Page Composition**
   - Compose pages from reusable components
   - Ensure proper component hierarchy
   - Maintain consistent page layouts
   - Handle edge cases and empty states

## Page Structure Pattern

```tsx
// app/[route]/page.tsx
export default function PageName() {
  return (
    <div className="min-h-screen bg-background">
      {/* Page content */}
    </div>
  )
}

export const metadata: Metadata = {
  title: "Page Title - Cyb3rChallenge",
  description: "Page description"
}
```

## Key Pages to Build

### Priority 1 (MVP)
1. `/create-challenge` - Challenge creation with AI chat
2. `/challenges` - Challenge library/grid
3. `/challenges/[id]` - Challenge detail/edit

### Priority 2 (Game Flow)
4. `/game/lobby/[sessionId]` - Game lobby
5. `/game/play/[sessionId]` - Gameplay view
6. `/results/[sessionId]` - Results/leaderboard

## State Management Patterns

### Local State (useState)
- Form inputs
- UI toggles (modals, dropdowns)
- Component-specific state

### Context API (when needed)
- Challenge creation flow
- Active game session
- User preferences

### Server State (future)
- Challenge data fetching
- User authentication
- Game session data

## Error Handling

- Implement error boundaries for page-level errors
- Show user-friendly error messages
- Provide recovery actions (retry, go back)
- Log errors for debugging

## Loading States

- Show loading skeletons for async content
- Use subtle spinners or progress indicators
- Maintain layout during loading (avoid layout shift)
- Provide feedback during long operations

## Reference Files

- Design principles: `.cursor/shared/design-principles.md`
- Code standards: `.cursor/shared/code-standards.md`
- UI components: `components/ui/`
