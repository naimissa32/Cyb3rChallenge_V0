Performance and architecture audit for Cyb3rChallenge using the perf-architect agent.

Scope: $ARGUMENTS

Run a structured audit based on the scope provided:

**If no arguments or "full"** — full audit across all categories:
1. Rendering strategy (Server Components, Suspense, streaming)
2. React 19 patterns (hooks correctness, re-renders, useOptimistic)
3. Data fetching (waterfalls, parallel fetches, caching)
4. Database/Prisma (N+1, pagination, indexes, transactions)
5. Supabase Realtime (channel lifecycle, memory leaks, scoped filters)
6. Bundle size (dynamic imports, tree shaking, barrel files)
7. API routes (streaming LLM, caching, rate limiting)
8. Design patterns (repository pattern, single responsibility, validation boundaries)

**If "render" or "rendering"** — only rendering strategy:
Scan all files in `app/` and `components/` for:
- Unnecessary `"use client"` on parent components
- Missing `Suspense` boundaries around async Server Components
- Missing `loading.tsx` on routes with data fetching
- `next/image` and `next/font` usage

**If "realtime"** — only Supabase Realtime patterns:
Scan all hooks and components for:
- Unsubscribed channels (missing `removeChannel` in cleanup)
- Channels without `filter` (full table subscriptions)
- Missing subscription status handling
- Memory leak patterns

**If "db" or "database"** — only database query patterns:
Scan all API routes and server functions for:
- N+1 query patterns
- `findMany()` without `take`
- Missing `select` (over-fetching)
- Missing transactions on multi-step writes

**If "bundle"** — only bundle size analysis:
Scan for:
- Imports that should use `next/dynamic`
- Barrel file re-exports
- Heavy third-party imports at component level

**If "api"** — only API route patterns:
Scan all files in `app/api/` for:
- Missing `ApiResponse<T>` format
- Missing Zod validation
- Non-streaming AI responses
- Missing error logging with route context

For each finding:
- Reference the exact file and line number
- Show the problematic code snippet
- Show the correct pattern to use
- Classify as 🔴 Critical | 🟡 Warning | 🔵 Suggestion

End with a prioritized action list: top 5 things to fix now, ordered by impact.
