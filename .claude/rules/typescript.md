---
name: typescript
description: TypeScript strict mode rules for Cyb3rChallenge
globs: ["**/*.ts", "**/*.tsx"]
---

# TypeScript Rules

## Strict Mode (Mandatory)

- **No `any` types** — use `unknown` when type is truly unknown, then narrow
- All exported functions must have **explicit return type annotations**
- Use `type` imports for type-only imports:
  ```typescript
  import type { Challenge } from "@/types/challenge"
  ```

## Zod Validation

All API inputs validated with Zod schemas in `lib/validations/`:

```typescript
export const challengeCreateSchema = z.object({ ... })
export type ChallengeCreateInput = z.infer<typeof challengeCreateSchema>
```

- Always export both schema AND inferred type
- Use `.safeParse()` not `.parse()` — handle errors gracefully

## Path Aliases

Always use `@/` alias. Never relative paths like `../../`:

```typescript
// Good
import { cn } from "@/lib/utils"

// Bad
import { cn } from "../../lib/utils"
```

## Naming Conventions

| Entity | Convention | Example |
|--------|------------|---------|
| Components | PascalCase | `ChallengeCard` |
| Files | kebab-case | `challenge-card.tsx` |
| Functions/variables | camelCase | `handleSubmit` |
| Constants | UPPER_SNAKE_CASE | `MAX_CHALLENGES` |
| Types/interfaces | PascalCase | `ChallengeCreateInput` |
| Boolean props | `is`, `has`, `can` prefix | `isLoading`, `hasError` |
