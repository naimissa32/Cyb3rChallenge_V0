Scaffold TypeScript types and matching Zod validation schema for Cyb3rChallenge.

Entity name/description: $ARGUMENTS

Steps:

1. **Determine where to place the output** based on the entity:
   - Domain entities (Challenge, Game, Player...) → `types/<domain>.ts` + `lib/validations/<domain>.ts`
   - API-specific shapes → `types/api.ts` extension
   - Reusable utility types → inline in the relevant types file

2. **Create the type definition** in `types/<domain>.ts`:

```typescript
// types/challenge.ts (example additions)

// Base entity type (mirrors Prisma model)
export type TaggedChallenge = {
  id: string
  title: string
  tags: string[]
  difficulty: "easy" | "medium" | "hard" | "expert"
  createdAt: Date
  updatedAt: Date
}

// Create input (subset for POST body)
export type TaggedChallengeCreateInput = Pick<TaggedChallenge, "title" | "tags" | "difficulty">

// Update input (all optional)
export type TaggedChallengeUpdateInput = Partial<TaggedChallengeCreateInput>

// API response shape (may differ from DB shape)
export type TaggedChallengeResponse = Omit<TaggedChallenge, "updatedAt"> & {
  questionCount: number
}

// List item (minimal fields for listings)
export type TaggedChallengeListItem = Pick<TaggedChallenge, "id" | "title" | "difficulty" | "createdAt">
```

3. **Create the Zod schema** in `lib/validations/<domain>.ts`:

```typescript
// lib/validations/challenge.ts (example additions)
import { z } from "zod"

export const taggedChallengeCreateSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(120, "Title too long"),
  tags: z.array(z.string().min(1).max(30)).min(1, "At least one tag required").max(10, "Too many tags"),
  difficulty: z.enum(["easy", "medium", "hard", "expert"]),
})

// Always export the inferred type from the schema (the source of truth for validation)
export type TaggedChallengeCreateInput = z.infer<typeof taggedChallengeCreateSchema>

export const taggedChallengeUpdateSchema = taggedChallengeCreateSchema.partial()
export type TaggedChallengeUpdateInput = z.infer<typeof taggedChallengeUpdateSchema>

// Query params schema (for GET requests with filters)
export const taggedChallengeQuerySchema = z.object({
  difficulty: z.enum(["easy", "medium", "hard", "expert"]).optional(),
  tags: z.string().optional(), // comma-separated
  page: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})
export type TaggedChallengeQuery = z.infer<typeof taggedChallengeQuerySchema>
```

4. **Rules to enforce:**
   - Types file exports `type` (not `interface`) — use `type` for consistency
   - Zod schema exports both schema AND inferred type
   - Create input types use `Pick<>` from the base type
   - Update input types use `Partial<>` of the create input
   - List item types use `Pick<>` with only fields needed for listings
   - Enum values as `z.enum(["a", "b"])` — also export as TypeScript union: `type Status = "a" | "b"`
   - Query param schemas use `z.coerce.number()` for number params (URL params are strings)
   - Validation messages are user-friendly (not "Invalid input" but "Must be between 1 and 100")
   - No `any` types — use `unknown` if the type is truly dynamic
   - Import from Zod: `import { z } from "zod"` — never from sub-paths

5. **Zod common patterns for this project:**

```typescript
// CUID ID validation
export const idSchema = z.string().cuid()

// Pagination
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

// Game session status
export const gameStatusSchema = z.enum(["lobby", "playing", "finished"])
export type GameStatus = z.infer<typeof gameStatusSchema>

// Challenge status
export const challengeStatusSchema = z.enum(["draft", "published", "archived"])
export type ChallengeStatus = z.infer<typeof challengeStatusSchema>
```

6. After creating, show:
   - The types added to `types/`
   - The Zod schemas added to `lib/validations/`
   - A usage example in an API route or component
