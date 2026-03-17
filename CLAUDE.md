# CLAUDE.md — Cyb3rChallenge

Guía para asistentes AI. **Leer antes de hacer cualquier cambio.**

---

## Proyecto

**Cyb3rChallenge** — Plataforma de entrenamiento en ciberseguridad con IA.

- Challenges basados en **CVEs reales** y threat intelligence actual
- Experiencia **"war room"**: tiempo real, multiplayer, stakes altos
- Modelo freemium. Target: pentesters, equipos de seguridad, estudiantes

**Estado**: MVP en desarrollo. Backend implementado, frontend funcional.

**Idioma del código**: TypeScript strict. **Idioma de respuestas**: Español.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16+ (App Router) |
| Language | TypeScript 5 (strict) |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Database | PostgreSQL via Supabase |
| ORM | Prisma |
| Validation | Zod |
| Real-time | Supabase Realtime |

---

## Commands

```bash
pnpm dev          # Start dev server (http://localhost:3000)
pnpm build        # Production build
pnpm lint         # ESLint
npx tsc --noEmit  # Type check
npx prisma studio # Database browser
```

---

## MCP Servers

Use los MCP servers configurados en `.mcp.json` según el contexto:

| Server | Cuándo usar |
|--------|-------------|
| **supabase** | Auth, storage, real-time subscriptions, database management |
| **postgres** | Queries SQL directas, debugging, inspección de esquema |
| **github** | PRs, issues, repo operations, code search |
| **context7** | Búsqueda semántica en documentación externa |
| **filesystem** | Operaciones de archivos fuera del proyecto |

**Ejemplos de uso:**
- Crear tabla → usa `supabase` MCP
- Debug query lenta → usa `postgres` MCP para EXPLAIN
- Crear PR → usa `github` MCP
- Buscar docs de librería → usa `context7` MCP

---

## Repository Structure

```
app/                    # Next.js App Router
├── challenges/         # Challenge views
├── create-challenge/   # AI creation flow
├── game/              # Lobby + gameplay
└── results/           # Post-game results

components/
├── ui/                # shadcn/ui (don't modify)
├── challenge/         # Challenge domain
└── game/              # Game domain

lib/
├── db/client.ts       # Prisma singleton
└── validations/       # Zod schemas

types/
├── challenge.ts       # Challenge types
├── game.ts           # Game types
└── api.ts            # ApiResponse<T>
```

---

## Database Schema

```
Challenge ──< Question ──< Option
    │               │
    │               └──< Response
    │
    └──< GameSession ──< Player ──< Response
```

| Model | Status values |
|-------|---------------|
| Challenge | `draft`, `published`, `archived` |
| Question | `multiple-choice`, `open-ended` |
| GameSession | `lobby`, `playing`, `finished` |

---

## Key Rules (detail in .claude/rules/)

### TypeScript
- No `any` — use `unknown`
- Explicit return types on exports
- `type` imports: `import type { X } from "@/types/x"`
- `@/` alias always (never `../../`)

### API Routes
- Return `ApiResponse<T>` always
- Validate with Zod `.safeParse()`
- Use `createSuccessResponse()` / `createErrorResponse()`

### Design System
- Only `green-500` accent
- `font-mono` for headings
- Dark theme, cyberpunk aesthetic

### Security
- Validate all inputs
- Never expose stack traces
- No secrets in code

---

## Slash Commands

| Command | Uso |
|---------|-----|
| `/check` | TypeScript + ESLint check |
| `/commit` | Conventional Commits format |
| `/db` | Prisma operations (generate, migrate, studio) |
| `/new-component` | Scaffold React component |
| `/new-api-route` | Scaffold API route |
| `/review` | Code review de cambios |

---

## Agents

| Agent | Cuándo usarlo |
|-------|---------------|
| `backend-architect` | API routes, middleware, server actions |
| `frontend-architect` | Components, pages, hooks |
| `database-specialist` | Schema, queries, migrations |
| `code-reviewer` | Después de escribir código |
| `ui-designer` | Diseño visual, Tailwind |
| `git-manager` | Commits, branches, PRs |
| `ai-challenge-generator` | LLM integration, prompts |
| `perf-architect` | Performance audits |

---

## Before Submitting Code

- [ ] `npx tsc --noEmit` passes
- [ ] No `console.log` in production code
- [ ] No `any` types
- [ ] API returns `ApiResponse<T>`
- [ ] Zod validation on inputs
- [ ] Commit follows Conventional Commits

---

## Lo que NO Hacer

- No `console.log` en producción
- No tipos `any` en TypeScript
- No modificar `components/ui/` directamente
- No proponer cambios sin leer el archivo primero
- No eliminar código sin mencionar por qué
