# CLAUDE.md — Cyb3rChallenge

Guía para asistentes AI trabajando en el codebase de Cyb3rChallenge. **Leer antes de hacer cualquier cambio.**

---

## Proyecto

**Cyb3rChallenge** — Plataforma de entrenamiento en ciberseguridad con IA.

- Genera challenges basados en **CVEs reales** y threat intelligence actual
- Experiencia **"war room"**: tiempo real, multiplayer, stakes altos — no es un quiz
- Modelo: freemium (gratis para individuos, enterprise para empresas)
- Target: pentesters, equipos de seguridad, estudiantes de ciberseguridad

**Estado**: MVP en desarrollo activo. Backend implementado, frontend funcional.

**Deployment**: Vercel (frontend), Supabase (database + real-time).

**Idioma del código**: TypeScript strict. **Idioma de respuestas**: Español.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16+ (App Router) |
| UI Runtime | React 19 |
| Language | TypeScript 5 (strict) |
| Styling | Tailwind CSS v4 |
| Component Library | shadcn/ui (Radix UI primitives) |
| Database | PostgreSQL via Supabase |
| ORM | Prisma |
| Validation | Zod |
| Forms | React Hook Form + `@hookform/resolvers` |
| Toasts | Sonner |
| Icons | Lucide React |
| Analytics | Vercel Analytics |
| Fonts | Geist (body), JetBrains Mono (code/headings) |
| Package Manager | pnpm (preferred) or npm |

---

## Repository Structure

```
/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout (metadata, fonts, Analytics)
│   ├── page.tsx                  # Landing page (marketing sections)
│   ├── globals.css               # Global styles and CSS variables
│   ├── challenges/
│   │   ├── page.tsx              # Challenges library listing
│   │   └── [id]/page.tsx         # Challenge detail view
│   ├── create-challenge/
│   │   └── page.tsx              # AI challenge creation flow
│   ├── game/
│   │   ├── lobby/[sessionId]/page.tsx   # Multiplayer lobby
│   │   └── play/[sessionId]/page.tsx    # Active gameplay
│   └── results/[sessionId]/page.tsx     # Post-game results
│
├── components/
│   ├── ui/                       # shadcn/ui base components (do not modify directly)
│   ├── challenge/                # Challenge domain components
│   │   ├── challenge-chat.tsx
│   │   ├── challenge-creator.tsx
│   │   ├── challenge-detail.tsx
│   │   ├── challenge-preview.tsx
│   │   ├── challenges-library.tsx
│   │   └── generation-steps.tsx
│   ├── game/                     # Game domain components
│   │   ├── game-lobby.tsx
│   │   ├── gameplay-view.tsx
│   │   └── results-view.tsx
│   ├── hero-section.tsx          # Landing page sections (one file each)
│   ├── stats-section.tsx
│   ├── problems-section.tsx
│   ├── solution-section.tsx
│   ├── challenge-demo.tsx
│   ├── features-section.tsx
│   ├── pricing-section.tsx
│   ├── enterprise-section.tsx
│   ├── cta-section.tsx
│   ├── navbar.tsx
│   ├── footer.tsx
│   ├── ai-challenge-creator.tsx  # Hero input / AI chat entrypoint
│   └── theme-provider.tsx
│
├── lib/
│   ├── db/
│   │   └── client.ts             # Prisma singleton (prevents multiple instances in dev)
│   ├── validations/
│   │   ├── challenge.ts          # Zod schemas for Challenge / Question / Option
│   │   └── game.ts               # Zod schemas for GameSession / Player / Answer
│   └── utils.ts                  # `cn()` utility (clsx + tailwind-merge)
│
├── types/
│   ├── challenge.ts              # Challenge, Question, Option, *CreateInput types
│   ├── game.ts                   # GameSession, Player, Response, *Input types
│   └── api.ts                    # ApiResponse<T>, ApiErrorCode, helper functions
│
├── hooks/
│   ├── use-mobile.ts             # Responsive breakpoint hook
│   └── use-toast.ts              # Toast notification hook
│
├── prisma/
│   └── schema.prisma             # Database schema (6 models)
│
├── public/                       # Static assets
├── styles/                       # Additional stylesheets
│
├── .cursor/                      # Cursor AI agent definitions
│   ├── agents/                   # Per-agent prompts and skills
│   ├── rules/                    # Agent rule files
│   ├── shared/                   # Shared docs (code-standards, design-principles, etc.)
│   └── plans/                    # Development roadmap documents
│
├── .github/
│   └── pull_request_template.md  # PR checklist template
│
├── next.config.mjs
├── tsconfig.json
├── postcss.config.mjs
├── components.json               # shadcn/ui configuration
└── package.json
```

---

## Development Commands

```bash
# Install dependencies
pnpm install

# Start development server (http://localhost:3000)
pnpm dev

# Production build
pnpm build

# Start production server
pnpm start

# Lint
pnpm lint

# Database migrations (run after schema changes)
npx prisma migrate dev --name <migration-name>

# Regenerate Prisma client (run after schema changes)
npx prisma generate

# Open Prisma Studio (database browser)
npx prisma studio
```

---

## Environment Variables

Create `.env.local` for local development:

```env
# Database — Supabase PostgreSQL connection string
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres

# Supabase (for auth and real-time, when implemented)
NEXT_PUBLIC_SUPABASE_URL=https://[PROJECT-REF].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# AI/LLM (for challenge generation, when implemented)
OPENAI_API_KEY=your-openai-key
# or
ANTHROPIC_API_KEY=your-anthropic-key
```

---

## Database Schema

Six Prisma models backed by Supabase PostgreSQL:

```
Challenge ──< Question ──< Option
    │               │
    │               └──< Response
    │
    └──< GameSession ──< Player ──< Response
                    └──────────────────────┘
```

| Model | Key fields | Status values |
|---|---|---|
| `Challenge` | title, scenario, creatorId | `draft`, `published`, `archived` |
| `Question` | type, text, correctAnswer, explanation, sources, order | `multiple-choice`, `open-ended` |
| `Option` | text, order | — |
| `GameSession` | challengeId, hostId, currentQuestion | `lobby`, `playing`, `finished` |
| `Player` | sessionId, name, score | — |
| `Response` | sessionId, questionId, playerId, answer, isCorrect, points | — |

All IDs use `cuid()`. Cascade deletes are applied on all foreign keys.

---

## API Response Standard

All API routes must return the unified `ApiResponse<T>` type from `types/api.ts`:

```typescript
// Success
{ success: true, data: T, message?: string }

// Error
{ success: false, error: { code: ApiErrorCode, message: string, details?: unknown } }
```

Use `createSuccessResponse()` and `createErrorResponse()` helper functions from `types/api.ts`.

**Error codes** (enum `ApiErrorCode`):
`VALIDATION_ERROR`, `NOT_FOUND`, `UNAUTHORIZED`, `FORBIDDEN`, `RATE_LIMIT_EXCEEDED`, `INTERNAL_ERROR`

---

## Planned API Routes (not yet implemented)

The backend API routes are planned in `.cursor/plans/backend-development-plan.md`. The `app/api/` directory does not exist yet. When implementing, follow this structure:

```
app/api/
├── challenges/
│   ├── route.ts                    # GET (list), POST (create)
│   ├── [id]/route.ts               # GET, PUT, DELETE
│   └── generate/
│       ├── route.ts                # POST — start AI generation
│       ├── chat/route.ts           # POST — chat interaction
│       └── [generationId]/
│           ├── route.ts            # GET — generation status
│           ├── regenerate/route.ts # POST
│           ├── edit/route.ts       # POST
│           └── save/route.ts       # POST
└── game/
    └── sessions/
        ├── route.ts                # POST — create session
        └── [id]/
            ├── route.ts            # GET
            ├── join/route.ts       # POST
            ├── start/route.ts      # POST
            ├── answer/route.ts     # POST
            └── results/route.ts    # GET
```

---

## Code Conventions

### TypeScript

- Strict mode — **no `any`** types. Use `unknown` when the type is truly unknown.
- All exported functions and component props must have explicit type annotations.
- Use `type` imports: `import type { Challenge } from "@/types/challenge"`.

### Component Structure (ordered)

```tsx
"use client" // only if needed

// 1. React/Next.js imports
import { useState, useEffect } from "react"

// 2. Third-party imports
import { toast } from "sonner"

// 3. Internal imports (absolute, using @/)
import { Button } from "@/components/ui/button"
import type { Challenge } from "@/types/challenge"

// 4. Types / interfaces
interface ComponentProps {
  challenge: Challenge
}

// 5. Component
export function ComponentName({ challenge }: ComponentProps) {
  // 6. Hooks
  // 7. Handlers
  // 8. Effects
  // 9. Return / JSX
}
```

### Naming

| Entity | Convention | Example |
|---|---|---|
| Components | PascalCase | `ChallengeCard` |
| Files | kebab-case | `challenge-card.tsx` |
| Functions / variables | camelCase | `handleSubmit` |
| Constants | UPPER_SNAKE_CASE | `MAX_CHALLENGES` |
| Types / interfaces | PascalCase | `ChallengeCreateInput` |
| Boolean props | `is`, `has`, `can` prefix | `isLoading`, `hasError` |

### Path Aliases

Always use the `@/` alias for internal imports. Never use relative paths like `../../`.

```typescript
// Good
import { cn } from "@/lib/utils"

// Bad
import { cn } from "../../lib/utils"
```

### Zod Validation

All API inputs must be validated with Zod schemas defined in `lib/validations/`. Schemas export both the schema and inferred types:

```typescript
export const challengeCreateSchema = z.object({ ... })
export type ChallengeCreateInput = z.infer<typeof challengeCreateSchema>
```

---

## Design System

The visual language follows a **minimalist dark theme** inspired by Jony Ive's "less is more" principle.

### Colors

| Role | Value | Usage |
|---|---|---|
| Background | `oklch(0.09 0 0)` / near-black | Page backgrounds |
| Foreground | `oklch(0.98 0 0)` / near-white | Primary text |
| Accent | `oklch(0.65 0.18 35)` / `green-500` | CTAs, highlights, brand |
| Muted | `green-500/8` to `green-500/25` | Focus states, subtle fills |

- **Do not** introduce new brand colors. Stick to green-500 with opacity variants.
- Gradients: only subtle ones already established (e.g., `from-white via-white to-green-500/80`).

### Typography

- **Geist**: body text, UI labels, general copy.
- **JetBrains Mono** (`font-mono`): code, technical content, headings.
- Use `font-mono` class for headings and monospace content.

### Spacing

Use the established Tailwind scale. Prefer generous whitespace:
- Section padding: `py-16` → `py-32` (responsive)
- Container: `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`
- Cards: `p-6` minimum.

### Component Rules

- **Cards**: subtle `border-border`, no heavy shadows, `backdrop-blur-sm` where appropriate.
- **Buttons**: green accent for primary, ghost for secondary. Smooth hover transitions (200–400ms).
- **Inputs**: clean border, green `ring` focus state.
- **No decorative elements**: no ornamental graphics, unnecessary icons, or purely decorative borders.
- **Animations**: subtle only. No bouncing or spinning. Canvas animations are intentionally disabled in the hero.

### Responsive

Mobile-first. Standard Tailwind breakpoints: `sm:640px`, `md:768px`, `lg:1024px`, `xl:1280px`.

### Estética Cyberpunk/War Room

El diseño debe reforzar la sensación de **"terminal de hacker real"**:

- Colores: verde terminal (#00FF41 / green-500), negro profundo (#0D0D0D), grises oscuros
- Tipografía: **monospace** para challenges/código, sans-serif para UI general
- Componentes deben sentirse como **herramientas reales**, no como un SaaS genérico
- Tono de contenido: urgente, técnico, inmersivo — operación real, no ejercicio académico
- Narrativas en segunda persona: "Tu objetivo es...", "Detectamos actividad sospechosa..."

---

## Git Conventions

### Branch Naming

```
<type>/<scope>/<description>
```

Types: `feature`, `fix`, `hotfix`, `refactor`, `docs`, `style`, `test`, `chore`

```
# Good
feature/challenge-creator/ai-chat-integration
fix/gameplay/timer-synchronization
docs/agents/add-git-manager-docs

# Bad
feature/new-stuff          ← too vague
feat/chat                  ← wrong prefix
feature/ChallengeCreator   ← wrong case
```

### Commit Messages (Conventional Commits)

```
<type>(<scope>): <subject>

<body — optional>

<footer — optional>
```

- **type**: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `ci`
- **subject**: imperative mood, no period, max 50 chars, lowercase after colon
- **body**: wrap at 72 chars, explain *why* not *what*
- **footer**: `Closes #123`, `BREAKING CHANGE: ...`

```
feat(challenge-creator): add AI chat integration

- Implement chat interface with message history
- Add real-time challenge preview
- Integrate with AI generation API

Closes #123
```

---

## Key Architectural Decisions

### `next.config.mjs` — TypeScript build errors ignored

```js
typescript: { ignoreBuildErrors: true }
```

This is intentional to allow Vercel deployments while TypeScript types are still being worked out. **Do not remove this without fixing all type errors first.**

### Prisma singleton pattern

`lib/db/client.ts` uses a `globalThis` singleton to prevent multiple Prisma client instances during Next.js hot reload in development. Always import `prisma` from this file.

### No API routes yet

The `app/api/` directory does not exist. All pages currently use mock/static data. When adding API routes, follow the structure in the backend development plan and always return `ApiResponse<T>`.

### Real-time: Supabase Realtime (not Socket.io)

The team decided to use **Supabase Realtime** (PostgreSQL change listeners) instead of Socket.io for game session sync. See `.cursor/shared/supabase-integration-guide.md` for patterns.

### shadcn/ui components

Components in `components/ui/` are generated by shadcn/ui. **Do not modify them directly.** If customization is needed, wrap them or extend via Tailwind classes.

---

## Important Files Reference

| File | Purpose |
|---|---|
| `.cursor/shared/code-standards.md` | Full coding standards with examples |
| `.cursor/shared/design-principles.md` | Visual design rules |
| `.cursor/shared/supabase-integration-guide.md` | Supabase setup and real-time patterns |
| `.cursor/plans/backend-development-plan.md` | 6-phase backend roadmap |
| `.cursor/agents/git-manager/nomenclature.md` | Branch and commit naming rules |
| `.github/pull_request_template.md` | PR checklist |
| `TECH_STACK.md` | Extended tech stack rationale |
| `BACKEND_DEVELOPMENT_GUIDE.md` | Backend implementation guide |
| `VIEWS_GUIDE.md` | UI views documentation |

---

## Before Submitting Code

- [ ] TypeScript compiles without new errors (`pnpm build`)
- [ ] No `console.log` or debug code left in
- [ ] Follows naming conventions (kebab-case files, PascalCase components)
- [ ] No `any` types introduced
- [ ] API responses use `ApiResponse<T>` format
- [ ] Zod validation on all API inputs
- [ ] Green-500 accent used correctly (sparingly, for emphasis)
- [ ] Mobile-first responsive design
- [ ] Keyboard accessible, semantic HTML
- [ ] Commit message follows Conventional Commits format
- [ ] Branch name follows `<type>/<scope>/<description>` pattern

---

## Lo que NO Hacer

- **No `console.log`** en código de producción
- **No tipos `any`** en TypeScript — usar `unknown` si es necesario
- **No strings hardcodeados** de UI — usar constantes
- **No componentes** que mezclen data fetching con presentación
- **No tocar archivos de `/public`** sin confirmar
- **No cambiar configuración de Tailwind** sin consultar
- **No eliminar código** sin mencionar qué se elimina y por qué
- **No proponer cambios** sin leer el archivo primero
- **No adivinar** — verificar con `read_file` antes de afirmar
