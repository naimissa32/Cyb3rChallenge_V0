# Cyb3rChallenge
AI-powered cybersecurity training platform — generates gamified incident response challenges from real CVEs.

## Stack
- Next.js 16+ (App Router), React 19, TypeScript 5 (strict)
- Tailwind CSS v4, shadcn/ui (Radix UI), Lucide icons
- PostgreSQL via Supabase, Prisma ORM
- Supabase Realtime (game sync — not Socket.io)
- Supabase Auth (SSR via `@supabase/ssr`)
- LLMs: Anthropic Claude (primary), OpenAI (fallback)
- Zod validation, React Hook Form, Sonner toasts
- Vitest + happy-dom (testing)

## Commands
```bash
pnpm install            # Install deps (runs prisma generate via postinstall)
pnpm dev                # Dev server at localhost:3000
pnpm build              # Production build (prisma generate + next build)
pnpm lint               # ESLint
pnpm test               # Vitest watch mode
pnpm test:run           # Vitest single run
npx prisma migrate dev  # Run migrations after schema changes
npx prisma studio       # DB browser
```

## Project Structure
- `app/` — Next.js App Router (pages + API routes)
- `components/` — UI components (`ui/` = shadcn, `challenge/` + `game/` = domain)
- `lib/` — Business logic (`services/`, `llm/`, `research/`, `db/`, `validations/`, `supabase/`)
- `types/` — Shared TypeScript types (`challenge.ts`, `game.ts`, `api.ts`, `conversation.ts`)
- `hooks/` — Custom React hooks
- `prisma/` — Schema + migrations
- `tests/` — Vitest tests (`integration/`, `llm/`, `research/`, `services/`)

## Environment Variables
- `DATABASE_URL` — Supabase PostgreSQL connection string
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anonymous key
- `ANTHROPIC_API_KEY` — Claude API key (primary LLM)
- `OPENAI_API_KEY` — OpenAI API key (fallback LLM)
- `NVD_API_KEY` — NVD vulnerability database API key

## Conventions
- Path alias: always `@/` for imports, never relative paths
- Prisma singleton: always import from `@/lib/db/client`
- `components/ui/` — shadcn generated, never modify directly
- Structured logger: use `logger` from `@/lib/utils/logger` with `LogCategory`
- JSON fields in Prisma: use `parseJsonField` / `stringifyJsonField` from `@/lib/db/helpers`

## Code Standards
- No `any` — use `unknown` when type is truly unknown
- Explicit type annotations on exports
- Use `type` imports: `import type { X } from "..."`
- Component file order: "use client" → React → third-party → internal → types → component
- Naming: PascalCase components, kebab-case files, camelCase functions, UPPER_SNAKE constants
- Boolean props: `is`/`has`/`can` prefix

## API Patterns
- All routes return `ApiResponse<T>` from `@/types/api`
- Use `createSuccessResponse()` / `createErrorResponse()` helpers
- Error codes: `VALIDATION_ERROR`, `NOT_FOUND`, `UNAUTHORIZED`, `FORBIDDEN`, `RATE_LIMIT_EXCEEDED`, `INTERNAL_ERROR`
- Validate all inputs with Zod schemas from `lib/validations/`
- Route structure: `app/api/{resource}/route.ts` for collections, `app/api/{resource}/[id]/route.ts` for items

## Design Principles
- Dark theme: near-black background `oklch(0.09 0 0)`, near-white text
- Accent: green-500 only — no other brand colors, use opacity variants
- Fonts: Geist (body), JetBrains Mono (code/headings via `font-mono`)
- Cyberpunk/war-room aesthetic: terminal feel, urgent tone, second-person narratives
- Subtle animations only — no bouncing, spinning, or decorative elements
- Mobile-first responsive: `sm:640`, `md:768`, `lg:1024`, `xl:1280`

## DB Patterns
- All IDs: `cuid()`
- Cascade deletes on all foreign keys
- JSON stored as `String` fields, parsed/stringified at service layer
- Tables use `@@map("snake_case")` naming
- Index foreign keys and frequently queried fields

## Domain Models
```
Challenge ──< Question ──< Option
    │               │
    │               └──< Response
    │
    └──< GameSession ──< Player ──< Response

ConversationSession — tracks challenge creation chat flow
ResearchCache — caches vulnerability research results with TTL
```

## Testing Conventions
- Framework: Vitest + happy-dom (config in `vitest.config.ts`, setup in `tests/setup.ts`)
- Test location mirrors source: `lib/services/foo.ts` → `tests/services/foo.test.ts`
- Directories: `tests/services/`, `tests/llm/`, `tests/research/`, `tests/integration/`
- Naming: `{module-name}.test.ts` — always `.test.ts`, never `.spec.ts`
- Structure: Arrange-Act-Assert in every test, one `describe` per module
- Mocking: `vi.mock('@/lib/db/client')` for Prisma, `vi.clearAllMocks()` in `beforeEach`
- No real API calls in tests — mock all external services (Anthropic, OpenAI, NVD, Supabase)
- JSON fields in mock data must use `JSON.stringify()` to match real DB behavior
- Run `pnpm test:run` before committing — all tests must pass

## Error Handling
- API routes: `try/catch` with `logger.error(LogCategory.API, ...)` — never `console.log`
- API errors return `createErrorResponse(ApiErrorCode.X, message)` — never raw JSON or stack traces
- Components: use Next.js `error.tsx` boundary per route segment for runtime errors
- Loading: use Next.js `loading.tsx` per route segment for Suspense fallbacks
- Client errors: `toast.error()` via Sonner for user-facing feedback
- Form validation: Zod + React Hook Form — show inline errors, never alert()
- Async operations: always handle rejected promises — no unhandled rejections
- LLM failures: retry up to 3 times, then fallback provider (Anthropic → OpenAI)
- Supabase Auth: `getCurrentUser()` returns `{ user: null, error }` on failure — never throws

## Git
- Branch: `<type>/<scope>/<description>` (e.g. `feature/gameplay/timer-sync`)
- Commits: Conventional Commits (`feat(scope): subject`)
- Co-author: `Co-Authored-By: Warp <agent@warp.dev>`

## Prohibitions
- No `console.log` in production code
- No hardcoded UI strings
- No data fetching mixed with presentation components
- No touching `components/ui/` or `/public` without confirming
- No removing code without explaining what and why
