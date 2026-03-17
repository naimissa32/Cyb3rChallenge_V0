---
name: security
description: Security rules and best practices for Cyb3rChallenge
globs: ["**/*.ts", "**/*.tsx", "app/api/**/*"]
---

# Security Rules

## Input Validation (Critical)

- **All API inputs must be validated with Zod** before processing
- Use `.safeParse()` — never trust raw input
- Validate at system boundaries (API routes, form submissions)

## Database Security

- Use Prisma ORM — never raw SQL queries unless absolutely necessary
- No SQL injection risk when using Prisma's query builder
- Always import from singleton: `import { prisma } from "@/lib/db/client"`

## Secrets Management

- Server-only vars: no `NEXT_PUBLIC_` prefix for secrets
- Never commit `.env`, `.env.local`, `.env.production`
- Never log secrets or credentials
- Never expose database errors to clients

## XSS Prevention

- Never use `dangerouslySetInnerHTML` without sanitization
- Escape user-generated content
- Use React's built-in escaping (JSX)

## Error Handling

- Log full errors server-side with context
- Return generic messages to clients:
  ```typescript
  // Server log
  console.error("[POST /api/challenges]", error)

  // Client response
  createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error")
  ```

## Protected Files (deny in settings.json)

- `.env`, `.env.local`, `.env.production`
- Any file containing credentials
- Database connection strings

## Destructive Operations

- `rm -rf`, `git push --force`, `git reset --hard` — blocked by default
- `npx prisma migrate reset` — requires confirmation
- `DROP`, `TRUNCATE`, `DELETE FROM` — detected by PreToolUse hook
