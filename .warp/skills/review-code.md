---
name: review-code
description: Review code changes against project-specific quality, security, and design standards before committing.
---

# Review Code

## Instructions

1. Check the diff or files to review:
   ```bash
   git --no-pager diff --staged   # staged changes
   git --no-pager diff            # unstaged changes
   ```

2. Run through each checklist section below. Flag issues as:
   - 🔴 **Blocker** — must fix before merge
   - 🟡 **Warning** — should fix, not a merge blocker
   - 🟢 **Suggestion** — optional improvement

## TypeScript Quality

- [ ] No `any` types introduced (use `unknown` if type is truly unknown)
- [ ] All exports have explicit type annotations
- [ ] `type` imports used: `import type { X } from "..."`
- [ ] No `console.log` — use `logger` from `@/lib/utils/logger`
- [ ] All imports use `@/` alias — no relative paths like `../../`
- [ ] Boolean props use `is`/`has`/`can` prefix

## API Routes (if applicable)

- [ ] Returns `ApiResponse<T>` via `createSuccessResponse`/`createErrorResponse`
- [ ] Input validated with Zod schema from `lib/validations/`
- [ ] Auth check via `getCurrentUser()` where needed
- [ ] Error handling with `try/catch` and `logger.error(LogCategory.API, ...)`
- [ ] Correct HTTP status codes (201 for create, 400 for validation, etc.)
- [ ] Prisma JSON fields use `JSON.stringify()`/`JSON.parse()` correctly

## Components (if applicable)

- [ ] File order: "use client" → React → third-party → internal → types → component
- [ ] Naming: PascalCase component, kebab-case filename
- [ ] No data fetching in presentation components
- [ ] shadcn/ui components used from `@/components/ui/` — not modified
- [ ] Responsive: mobile-first with `sm:`, `md:`, `lg:`, `xl:` breakpoints
- [ ] Green-500 accent used correctly — no other brand colors

## Database (if applicable)

- [ ] New models use `cuid()` IDs and `@@map("snake_case")`
- [ ] Foreign keys have `onDelete: Cascade`
- [ ] Foreign keys and frequently queried fields are indexed
- [ ] JSON fields stored as `String`, parsed with `parseJsonField`/`stringifyJsonField`
- [ ] Migration created: `npx prisma migrate dev --name descriptive-name`

## Security

- [ ] No secrets or API keys in code
- [ ] User input validated and sanitized
- [ ] Auth checks on protected routes
- [ ] No SQL injection vectors (Prisma parameterizes, but check raw queries)
- [ ] Error responses don't leak internal details to clients

## Git

- [ ] Commit message follows Conventional Commits: `feat(scope): subject`
- [ ] Branch follows `<type>/<scope>/<description>`
- [ ] Co-author line included: `Co-Authored-By: Warp <agent@warp.dev>`

## Key Rules

- Run `pnpm lint` and `pnpm build` before flagging as ready
- If new tests are needed, write them in `tests/` mirroring the source path
- Verify with `pnpm test:run` that existing tests still pass

## Examples

- "Review my staged changes before I commit"
- "Check if this API route follows our patterns"
- "Audit this component for accessibility and design compliance"
