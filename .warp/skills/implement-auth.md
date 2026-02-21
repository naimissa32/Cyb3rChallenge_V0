---
name: implement-auth
description: Implement authentication flows and middleware using Supabase Auth SSR — protect routes, get current user, handle sessions.
---

# Implement Auth

## Instructions

1. Understand the auth architecture:
   - **Supabase Auth** via `@supabase/ssr` — cookie-based sessions
   - **Server client** → `lib/supabase/server.ts` — for Server Components, Server Actions, Route Handlers
   - **Client client** → `lib/supabase/client.ts` — for Client Components (browser)
   - **Middleware** → `lib/middleware/auth.ts` — `getCurrentUser()` and `requireAuth()`
   - Auth is optional in dev — `createClient()` returns `null` if Supabase is not configured

2. Protecting an API route (most common pattern):

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/middleware/auth'
import { ApiErrorCode, createErrorResponse } from '@/types/api'

export async function POST(request: NextRequest) {
  // 1. Check auth
  const { user, error: authError } = await getCurrentUser()
  if (authError || !user) {
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.UNAUTHORIZED, 'Authentication required'),
      { status: 401 }
    )
  }

  // 2. Use user.id for ownership checks, creating records, etc.
  const data = await prisma.challenge.create({
    data: { ...input, creatorId: user.id },
  })
}
```

3. Auth check levels:
   - **`getCurrentUser()`** — returns `{ user, error }`, does NOT throw. Use when auth is optional or you need custom error handling.
   - **`requireAuth()`** — returns user or throws. Use in Server Actions or when you want to catch at a higher level.

```typescript
// getCurrentUser — soft check (returns null if not authenticated)
const { user, error } = await getCurrentUser()
if (!user) {
  // Handle unauthenticated — return 401, redirect, show login, etc.
}

// requireAuth — hard check (throws if not authenticated)
try {
  const user = await requireAuth()
  // user is guaranteed to exist here
} catch (error) {
  // Handle auth failure
}
```

4. How `getCurrentUser` works internally:
   - Calls `createClient()` from `@/lib/supabase/server` (reads cookies)
   - Calls `supabase.auth.getUser()` — validates JWT signature server-side
   - Returns `{ user: { id, email }, error: null }` on success
   - Returns `{ user: null, error: string }` on failure
   - If Supabase is not configured (dev mode), returns `{ user: null, error }` gracefully

5. Authorization patterns (ownership checks):

```typescript
// Verify resource ownership
const challenge = await prisma.challenge.findUnique({ where: { id } })
if (challenge.creatorId !== user.id) {
  return NextResponse.json(
    createErrorResponse(ApiErrorCode.FORBIDDEN, 'Not authorized'),
    { status: 403 }
  )
}

// Host-only game actions
const session = await prisma.gameSession.findUnique({
  where: { id: sessionId },
})
if (session.hostId !== user.id) {
  return NextResponse.json(
    createErrorResponse(ApiErrorCode.FORBIDDEN, 'Only the host can perform this action'),
    { status: 403 }
  )
}
```

6. Supabase client creation contexts:

```typescript
// Server Component / Server Action / Route Handler
import { createClient } from '@/lib/supabase/server'
const supabase = await createClient()

// Client Component (browser)
import { createClient } from '@/lib/supabase/client'
const supabase = createClient()

// Middleware (Next.js middleware.ts at root)
import { createServerClient } from '@supabase/ssr'
// Uses request/response cookies directly
```

7. When adding a new protected feature:
   - Add auth check as the FIRST step in the route handler
   - Use `getCurrentUser()` (not `requireAuth()`) in API routes for explicit status codes
   - Use `requireAuth()` in Server Actions where you want to throw
   - Always check ownership/permissions AFTER auth — `401` for not logged in, `403` for not authorized
   - Log auth failures with `logger.warn(LogCategory.API, ...)` — never expose internal errors to client

8. Rate limiting with auth (existing pattern in `lib/middleware/rate-limit.ts`):
   - Rate limits are per-user when authenticated, per-IP when anonymous
   - `getCurrentUser()` is called within the rate limiter to identify the user

## Key Rules

- Always use `getCurrentUser()` from `@/lib/middleware/auth` — never call Supabase directly in routes
- Auth check is ALWAYS the first step in protected route handlers
- `401 UNAUTHORIZED` = not logged in, `403 FORBIDDEN` = logged in but not allowed
- Never trust client-provided user IDs — always derive from `getCurrentUser()`
- Server client (`lib/supabase/server.ts`) uses cookies — works in RSC, Server Actions, Route Handlers
- Client client (`lib/supabase/client.ts`) uses browser session — works in Client Components
- `createClient()` returns `null` if Supabase env vars are missing — handle gracefully in dev

## Examples

- "Add auth to the challenge deletion endpoint"
- "Implement host-only access for game session controls"
- "Add an admin role check for publishing challenges"
- "Protect the research cache endpoints"
