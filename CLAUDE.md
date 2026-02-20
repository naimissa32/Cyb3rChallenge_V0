# CLAUDE.md — Cyb3rChallenge

AI assistant guide for the Cyb3rChallenge codebase. Read this before making any changes.

---

## Project Overview

**Cyb3rChallenge** is an AI-powered cybersecurity training platform. Organizations use it to generate and play interactive, gamified security challenges based on real-world vulnerabilities. Think Kahoot, but for cybersecurity training — challenges are created via an AI chat interface, enriched with live CVE/threat data, and played in real-time multiplayer sessions.

**Current state**: MVP frontend is complete (landing page, challenge creation UI, game views). Backend API routes, database integration, and AI/LLM services are planned/in progress.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16+ (App Router) |
| Language | TypeScript 5 (strict mode) |
| Styling | Tailwind CSS 4 + shadcn/ui |
| UI Primitives | Radix UI |
| Forms | react-hook-form + Zod |
| Database | Supabase (PostgreSQL) |
| ORM | Prisma |
| Real-time | Supabase Realtime |
| Auth | Supabase Auth |
| LLM | OpenAI GPT-4 (primary), Anthropic Claude (fallback) |
| Deployment | Vercel |
| Package manager | pnpm (preferred), npm (fallback) |
| Analytics | @vercel/analytics |

---

## Repository Structure

```
/
├── app/                        # Next.js App Router
│   ├── layout.tsx              # Root layout (Geist + JetBrains Mono fonts, Analytics)
│   ├── page.tsx                # Landing page
│   ├── globals.css             # Global styles
│   ├── create-challenge/       # AI challenge creation flow
│   │   └── page.tsx
│   ├── challenges/             # Challenge library
│   │   ├── page.tsx            # List all challenges
│   │   └── [id]/page.tsx       # Challenge detail/edit
│   ├── game/
│   │   ├── lobby/[sessionId]/page.tsx
│   │   └── play/[sessionId]/page.tsx
│   └── results/[sessionId]/page.tsx
│
├── components/
│   ├── challenge/              # Challenge-specific components
│   │   ├── challenge-chat.tsx
│   │   ├── challenge-creator.tsx
│   │   ├── challenge-detail.tsx
│   │   ├── challenge-preview.tsx
│   │   ├── challenges-library.tsx
│   │   └── generation-steps.tsx
│   ├── game/                   # Game session components
│   │   ├── game-lobby.tsx
│   │   ├── gameplay-view.tsx
│   │   └── results-view.tsx
│   ├── ui/                     # shadcn/ui components (DO NOT hand-edit)
│   └── [landing sections]      # hero-section, navbar, footer, features-section, etc.
│
├── lib/
│   ├── db/client.ts            # Prisma singleton (prevents hot-reload connection leaks)
│   ├── utils.ts                # cn() utility (clsx + tailwind-merge)
│   └── validations/
│       ├── challenge.ts        # Zod schemas for Challenge/Question/Option
│       └── game.ts             # Zod schemas for GameSession/Player/Response
│
├── types/
│   ├── challenge.ts            # Challenge, Question, Option, input types
│   ├── game.ts                 # GameSession, Player, Response types
│   └── api.ts                  # API request/response types
│
├── prisma/
│   └── schema.prisma           # Database schema (6 models)
│
├── .cursor/                    # Cursor AI agent configuration
│   ├── rules/                  # Per-agent rules
│   ├── agents/                 # Agent prompts, skills, tools
│   ├── plans/                  # Development plans
│   └── shared/                 # design-principles.md, code-standards.md, etc.
│
├── public/                     # Static assets (icons, images)
├── styles/                     # Additional global styles
├── next.config.mjs             # Next.js config (TS errors ignored in build, images unoptimized)
├── tsconfig.json               # TypeScript config (strict, paths alias @/*)
├── components.json             # shadcn/ui config
└── postcss.config.mjs          # PostCSS config
```

---

## Development Commands

```bash
# Install dependencies (prefer pnpm)
pnpm install

# Run development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Lint code
pnpm lint

# Database: generate Prisma client after schema changes
npx prisma generate

# Database: create and apply migrations
npx prisma migrate dev --name <migration-name>

# Database: open Prisma Studio GUI
npx prisma studio
```

> **Note**: `next.config.mjs` has `typescript.ignoreBuildErrors: true`. TypeScript errors will NOT fail the build. Always verify types manually or via `tsc --noEmit`.

---

## Environment Variables

Copy `.env.local` (not committed). Required variables:

```bash
# Database (Supabase PostgreSQL)
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres"

# Supabase
NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT-REF].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="..."
SUPABASE_SERVICE_ROLE_KEY="..."

# LLM APIs
OPENAI_API_KEY="sk-..."
ANTHROPIC_API_KEY="sk-ant-..."   # Optional fallback
```

Never commit `.env*` files — they are in `.gitignore`.

---

## Database Schema

Six Prisma models on Supabase PostgreSQL:

```
Challenge ──< Question ──< Option
    │
    └──< GameSession ──< Player
              │              │
              └──< Response ─┘
```

- **Challenge**: `id`, `title`, `scenario`, `creatorId?`, `status` (draft|published|archived)
- **Question**: `type` (multiple-choice|open-ended), `text`, `correctAnswer`, `explanation`, `sources` (JSON array of URLs), `order`
- **Option**: MCQ answer options with `order`
- **GameSession**: `status` (lobby|playing|finished), `currentQuestion`, `hostId?`
- **Player**: `name`, `score`, `joinedAt`
- **Response**: `answer`, `isCorrect`, `points`, `answeredAt`

All IDs use `cuid()`. Cascading deletes are set on all foreign keys.

---

## Code Conventions

### TypeScript

- **Strict mode is on** — no `any` types; use `unknown` when type is genuinely unknown
- `@/` is the absolute import alias for the project root
- Import order: React/Next.js → third-party → internal components → types

```tsx
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ChallengeCard } from "@/components/challenge/challenge-card"
import type { Challenge } from "@/types/challenge"
```

### Naming

| Item | Convention | Example |
|------|-----------|---------|
| Components | PascalCase | `ChallengeCard` |
| Files | kebab-case | `challenge-card.tsx` |
| Functions/variables | camelCase | `handleSubmit` |
| Constants | UPPER_SNAKE_CASE | `MAX_QUESTIONS` |
| Types/Interfaces | PascalCase | `ChallengeCreateInput` |

### Component Structure

```tsx
"use client"  // Only when needed (hooks, event handlers, browser APIs)

// 1. Imports
import { useState } from "react"
import { Button } from "@/components/ui/button"

// 2. Types
interface MyComponentProps {
  value: string
  onChange: (value: string) => void
}

// 3. Component (named export)
export function MyComponent({ value, onChange }: MyComponentProps) {
  // 4. Hooks
  const [local, setLocal] = useState(false)

  // 5. Handlers
  const handleClick = () => { ... }

  // 6. Effects (if needed)
  useEffect(() => { ... }, [])

  // 7. Render
  return ( ... )
}
```

- Use **named exports** for components (not default exports in component files)
- Page files (`app/**/page.tsx`) use default exports
- Add `"use client"` only when the component uses hooks, event listeners, or browser APIs

### Validation

Use Zod for all form and API validation. Schemas live in `lib/validations/`.

```tsx
import { z } from "zod"

const ChallengeSchema = z.object({
  title: z.string().min(1).max(200),
  scenario: z.string().min(10),
})

type ChallengeInput = z.infer<typeof ChallengeSchema>
```

### Styling

- Use Tailwind CSS utility classes exclusively — no inline `style` props
- Use `cn()` from `lib/utils.ts` (clsx + tailwind-merge) for conditional classes:

```tsx
import { cn } from "@/lib/utils"

<div className={cn("base-class", isActive && "active-class", className)} />
```

- Follow the design system (see Design System section below)
- **Do not hand-edit** `components/ui/` — these are managed by shadcn/ui CLI

### Error Handling

```tsx
async function fetchChallenge(id: string) {
  try {
    const res = await fetch(`/api/challenges/${id}`)
    if (!res.ok) throw new Error(res.statusText)
    return await res.json()
  } catch (error) {
    console.error("Error fetching challenge:", error)
    toast.error("Failed to load challenge")  // sonner
    throw error
  }
}
```

---

## Design System

The UI follows **Jony Ive's minimalist aesthetic**: function over form, no decoration.

### Colors (oklch)

| Token | Value | Usage |
|-------|-------|-------|
| Background | `oklch(0.09 0 0)` | Page background (near-black) |
| Foreground | `oklch(0.98 0 0)` | Primary text (near-white) |
| Accent/Primary | `oklch(0.65 0.18 35)` | Green — CTAs, highlights, focus rings |
| Border | `oklch(0.22 0 0)` | Subtle borders |

### Typography

- **Body text**: Geist (sans-serif)
- **Code & headings**: JetBrains Mono (monospace)
- Line-height: 1.5–1.75 for body; clear hierarchy via size/weight, not color

### Spacing Scale

```
0.5rem  Tight (between related items)
1rem    Standard (component padding)
1.5rem  Comfortable (section gaps)
2rem    Generous (major sections)
4rem    Maximum (page sections)
```

### Interactions

- Transitions: 200–400ms, `ease-out`
- Hover: opacity or subtle scale (0.95–1.05), never color shifts
- Focus: green ring at low opacity (8–25%)
- No bouncing, spinning, or distracting animations

### Accessibility

- WCAG AA minimum contrast (4.5:1 for body text, 3:1 for large text/UI)
- All interactive elements keyboard-accessible with visible focus indicators
- Semantic HTML (`<button>`, `<nav>`, `<main>`, `<header>`, etc.)
- Minimum touch target: 44×44px

---

## Git Conventions

### Branch Names

```
<type>/<scope>/<description>
```

Types: `feature`, `fix`, `hotfix`, `refactor`, `docs`, `style`, `test`, `chore`

```
feature/challenge-creator/ai-chat-integration
fix/gameplay/timer-synchronization
docs/agents/add-research-agent-docs
```

### Commit Messages (Conventional Commits)

```
<type>(<scope>): <subject>

<body>       # optional — what and why, not how
<footer>     # optional — Closes #123, BREAKING CHANGE: ...
```

```
feat(challenge-creator): add AI chat integration
fix(gameplay): resolve timer synchronization issue
refactor(components): extract shared challenge logic
docs(agents): add git manager documentation
```

- Subject: imperative mood, lowercase, no period, ≤50 chars
- Body: wrap at 72 chars, use bullet points for multiple changes

### Pull Requests

Title follows the same conventional commit format. Required PR sections:
1. Description (what and why)
2. Type (Feature / Fix / Refactor / Docs / Style / Test / Chore)
3. Changes Made (bullet list)
4. Testing notes
5. Screenshots (for UI changes)
6. Checklist (style, self-review, tests, accessibility, responsiveness)

---

## Planned Backend API Routes

Not yet implemented. Planned structure under `app/api/`:

```
/api/challenges                    GET (list), POST (create)
/api/challenges/[id]               GET, PUT, DELETE
/api/challenges/generate/chat      POST (AI chat for challenge creation)
/api/challenges/generate           POST (trigger generation)
/api/challenges/generate/[id]      GET (generation status/progress)
/api/challenges/generate/[id]/save POST (save generated challenge to DB)
/api/game/sessions                 POST (create session)
/api/game/sessions/[id]            GET
/api/game/sessions/[id]/join       POST
/api/game/sessions/[id]/start      POST
/api/game/sessions/[id]/answer     POST
/api/game/sessions/[id]/results    GET
```

All API responses should follow a consistent envelope: `{ data, error, message }`.

---

## Agent System (Cursor AI)

The project uses a structured multi-agent system defined in `.cursor/`. Each agent has rules, a prompt, and optional skills/tools. When writing code in a specific domain, consult the relevant agent's rules.

| Agent | Role | Rules file |
|-------|------|-----------|
| `project-manager` | Director — coordinates all agents | `.cursor/rules/project-manager.md` |
| `frontend-architect` | Frontend architecture & design consistency | `.cursor/rules/frontend-architect.md` |
| `ui-designer` | UI components, visual consistency | `.cursor/rules/ui-designer.md` |
| `view-builder` | Pages, routing, page-level state | `.cursor/rules/view-builder.md` |
| `gamification-specialist` | Scoring, leaderboards, game mechanics | `.cursor/rules/gamification-specialist.md` |
| `integration-specialist` | API integration, data flow | `.cursor/rules/integration-specialist.md` |
| `git-manager` | Branches, commits, PRs | `.cursor/rules/git-manager.md` |
| `backend-architect` | API architecture, system design | `.cursor/rules/backend-architect.md` |
| `database-specialist` | Schema, migrations, query optimization | `.cursor/rules/database-specialist.md` |
| `ai-llm-specialist` | LLM integration, prompt engineering, RAG | `.cursor/rules/ai-llm-specialist.md` |
| `research-agent` | CVE research, security feed integration | `.cursor/rules/research-agent.md` |
| `websocket-specialist` | Supabase Realtime, real-time game sync | `.cursor/rules/websocket-specialist.md` |

Shared standards are in `.cursor/shared/`:
- `design-principles.md` — full design system rules
- `code-standards.md` — TypeScript/React conventions
- `gamification-guidelines.md` — game element design rules

---

## Key Patterns and Notes

### Prisma Client Singleton

`lib/db/client.ts` exports a singleton `prisma` instance. This prevents exhausting database connections during hot module reload in development. Always import from this file:

```tsx
import { prisma } from "@/lib/db/client"
```

### Server vs. Client Components

- Default to **Server Components** in `app/` pages — they can access the database directly
- Add `"use client"` only when the component uses React hooks, browser APIs, or event listeners
- Heavy client components should be lazily loaded via `next/dynamic`

### Form Pattern

```tsx
"use client"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

const schema = z.object({ title: z.string().min(1) })
type FormData = z.infer<typeof schema>

export function MyForm() {
  const form = useForm<FormData>({ resolver: zodResolver(schema) })
  // ...
}
```

### Real-time (Supabase Realtime)

For game sessions, subscribe to PostgreSQL change events:
- `INSERT` on `players` → player joined lobby
- `UPDATE` on `game_sessions` (status → playing) → game started
- `UPDATE` on `game_sessions` (current_question) → next question
- `INSERT` on `responses` → answer submitted
- `UPDATE` on `players` (score) → leaderboard update
- `UPDATE` on `game_sessions` (status → finished) → game over

### shadcn/ui Components

Components in `components/ui/` are generated by the shadcn/ui CLI and configured via `components.json`. Do not manually edit these files. To add a new component:

```bash
npx shadcn@latest add <component-name>
```

---

## Pre-Commit Checklist

Before committing:
- [ ] TypeScript compiles: `tsc --noEmit`
- [ ] Lint passes: `pnpm lint`
- [ ] No `console.log` or debug code left in
- [ ] Follows naming conventions
- [ ] Proper error handling with user-facing messages
- [ ] Accessible (keyboard navigation, contrast ratios)
- [ ] Responsive (mobile-first, tested at sm/md/lg breakpoints)
- [ ] No `.env*` files staged
- [ ] No `any` types introduced
