---
name: manage-database
description: Create and modify Prisma models, run migrations, and handle JSON field serialization with project helpers.
---

# Manage Database

## Instructions

1. When adding or modifying a Prisma model in `prisma/schema.prisma`:

```prisma
model NewModel {
  id        String   @id @default(cuid())
  // Required fields
  name      String
  status    String   @default("active")
  
  // JSON fields — stored as String, parsed at service layer
  metadata  String?  // JSON object
  tags      String?  // JSON array
  
  // Relations
  parentId  String
  parent    ParentModel @relation(fields: [parentId], references: [id], onDelete: Cascade)
  children  ChildModel[]
  
  // Timestamps
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Indexes — always index foreign keys and frequently queried fields
  @@index([parentId])
  @@index([status])
  @@map("new_models")  // snake_case table name
}
```

2. Model checklist — every model MUST have:
   - `id String @id @default(cuid())` — never UUID or auto-increment
   - `@@map("snake_case_plural")` — table naming convention
   - `onDelete: Cascade` on all relation fields
   - `@@index` on all foreign key fields
   - `@@index` on fields used in `WHERE` clauses frequently (status, cacheKey, etc.)
   - JSON fields as `String` or `String?` — never use Prisma `Json` type

3. After modifying the schema, run migration:

```bash
npx prisma migrate dev --name descriptive-kebab-case-name
```

   Migration naming examples:
   - `add-player-streak-field`
   - `create-achievement-model`
   - `add-index-on-session-status`
   - `rename-metadata-to-config`

4. After migration, regenerate the client:

```bash
npx prisma generate
```

   Note: `pnpm install` runs `prisma generate` via postinstall automatically.

5. JSON field handling — ALWAYS use project helpers from `@/lib/db/helpers`:

**Reading from DB (parse):**
```typescript
import { parseJsonField } from '@/lib/db/helpers'
import type { CollectedParams } from '@/types/conversation'

const dbRecord = await prisma.conversationSession.findUnique({ where: { id } })
const params = parseJsonField<CollectedParams>(dbRecord.collectedParams, {})
const history = parseJsonField<Message[]>(dbRecord.history, [])
```

**Writing to DB (stringify):**
```typescript
import { stringifyJsonField } from '@/lib/db/helpers'

await prisma.conversationSession.update({
  where: { id },
  data: {
    collectedParams: stringifyJsonField(params),
    history: stringifyJsonField(messages),
  },
})
```

**For domain-specific fields, use typed helpers:**
```typescript
import {
  parseResearchSources, stringifyResearchSources,
  parseMetadata, stringifyMetadata,
  parseQuestionSources, stringifyQuestionSources,
} from '@/lib/db/helpers'
```

6. When adding a new JSON field type, create typed helpers in `lib/db/helpers.ts`:

```typescript
export function parseNewField(
  jsonString: string | null | undefined
): NewFieldType {
  return parseJsonField<NewFieldType>(jsonString, defaultValue)
}

export function stringifyNewField(
  data: NewFieldType | null | undefined
): string | null {
  return stringifyJsonField(data)
}
```

7. Prisma client usage — always import the singleton:

```typescript
import { prisma } from '@/lib/db/client'
```

   Never instantiate `new PrismaClient()` directly — the singleton uses a Proxy for lazy initialization and connection pooling.

8. Common query patterns:

**Atomic score increment (never read-then-write):**
```typescript
await prisma.player.update({
  where: { id: playerId },
  data: { score: { increment: points } },
})
```

**Unique constraint handling:**
```typescript
try {
  await prisma.response.create({ data: responseData })
} catch (error) {
  if ((error as any).code === 'P2002') {
    // Duplicate: sessionId + playerId + questionId already exists
    return existingResponse
  }
  throw error
}
```

**Include relations:**
```typescript
const challenge = await prisma.challenge.findUnique({
  where: { id },
  include: {
    questions: {
      include: { options: true },
      orderBy: { order: 'asc' },
    },
  },
})
```

## Key Rules

- Never use Prisma `Json` type — always `String` with helpers
- Never use `@default(autoincrement())` — always `@default(cuid())`
- Never `new PrismaClient()` — always `import { prisma } from '@/lib/db/client'`
- Always `onDelete: Cascade` on foreign keys
- JSON parse/stringify happens at service layer, never in API routes directly
- Run `npx prisma migrate dev` after every schema change — don't accumulate changes
- Use `npx prisma studio` to inspect data during development

## Examples

- "Add an achievements table linked to players"
- "Add a difficulty field to the Challenge model"
- "Create a JSON field for storing game configuration"
- "Add an index to improve query performance on game sessions"
