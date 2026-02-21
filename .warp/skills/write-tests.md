---
name: write-tests
description: Write and organize Vitest tests — mocking Prisma and Supabase, fixtures, naming conventions, and what to test.
---

# Write Tests

## Instructions

1. Determine the test category and location:
   - **Service logic** → `tests/services/{service-name}.test.ts`
   - **LLM/prompt logic** → `tests/llm/{module-name}.test.ts`
   - **Research sources** → `tests/research/{source-name}.test.ts`
   - **API integration** → `tests/integration/{feature-name}.test.ts`
   - **React hooks** (if needed) → `tests/hooks/{hook-name}.test.ts`

2. Follow the test file structure:

```typescript
/**
 * {Module Name} Tests
 *
 * Unit tests for {module description}
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { functionUnderTest } from '@/lib/services/{module}'
import type { SomeType } from '@/types/{domain}'

// Mocks (at top level, before describe)
vi.mock('@/lib/db/client', () => ({
  prisma: {
    modelName: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      upsert: vi.fn(),
    },
  },
}))

describe('{Module Name}', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should {expected behavior}', async () => {
    // Arrange — setup mocks and data
    const { prisma } = await import('@/lib/db/client')
    const mockData = { id: 'test_123', /* ... */ }
    ;(prisma.modelName.findUnique as any).mockResolvedValueOnce(mockData)

    // Act — call the function
    const result = await functionUnderTest('test_123')

    // Assert — verify output and calls
    expect(result).toBeDefined()
    expect(result.id).toBe('test_123')
    expect(prisma.modelName.findUnique).toHaveBeenCalledWith({
      where: { id: 'test_123' },
    })
  })
})
```

3. Mock patterns for project dependencies:

**Prisma** (most common):
```typescript
vi.mock('@/lib/db/client', () => ({
  prisma: {
    challenge: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    // Add only the models your test touches
  },
}))

// Access mock inside test:
const { prisma } = await import('@/lib/db/client')
;(prisma.challenge.findUnique as any).mockResolvedValueOnce(mockChallenge)
```

**Supabase Auth**:
```typescript
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: 'user_123', email: 'test@example.com' } },
        error: null,
      }),
    },
  }),
}))
```

**Logger** (suppress output):
```typescript
vi.mock('@/lib/utils/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
  LogCategory: {
    API: 'API',
    LLM: 'LLM',
    RESEARCH: 'RESEARCH',
    GAME: 'GAME',
    DB: 'DB',
  },
}))
```

**External APIs** (Anthropic, OpenAI, NVD):
```typescript
vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn().mockImplementation(() => ({
    messages: {
      create: vi.fn().mockResolvedValue({
        content: [{ type: 'text', text: '{"title":"Test"}' }],
      }),
    },
  })),
}))
```

4. Fixture patterns for common domain objects:

```typescript
// Inline fixtures — use for small, test-specific data
const mockChallenge = {
  id: 'challenge_123',
  title: 'Test Challenge',
  scenario: 'Test scenario',
  creatorId: 'user_123',
  researchSources: JSON.stringify(['https://example.com']),
  metadata: null,
  status: 'draft',
  createdAt: new Date(),
  updatedAt: new Date(),
}

// For JSON fields in Prisma: always use JSON.stringify() in fixtures
const mockSession = {
  id: 'session_123',
  stage: 'greeting',
  collectedParams: JSON.stringify({ topic: 'AWS IAM' }),
  history: JSON.stringify([]),
  expiresAt: new Date(Date.now() + 3600000),
}
```

5. Test naming conventions:
   - `it('should {verb} {expected outcome}')` — positive cases
   - `it('should return null for {edge case}')` — null/empty cases
   - `it('should throw when {invalid condition}')` — error cases
   - `it('should handle {boundary condition}')` — edge cases

6. What to test vs what NOT to test:

**Always test:**
- Service functions (business logic)
- Validation schemas (Zod parse/reject)
- Response parsers (JSON extraction, edge cases)
- State transitions (conversation stages, game states)
- Error handling paths (expired sessions, missing data)
- JSON field parsing/stringifying

**Don't test:**
- shadcn/ui components
- Prisma generated client
- Next.js framework internals
- Third-party library behavior
- Simple type re-exports

## Running Tests

```bash
pnpm test              # Watch mode (development)
pnpm test:run          # Single run (CI / pre-commit)
pnpm test -- --coverage  # With coverage report
```

## Key Rules

- Always use `vi.clearAllMocks()` in `beforeEach` — prevent mock state leakage
- Use `mockResolvedValueOnce` (not `mockResolvedValue`) — explicit per-call control
- Access mocks via dynamic `await import()` inside tests — required for `vi.mock` hoisting
- Arrange-Act-Assert structure in every test
- No real API calls — mock all external services
- Test env vars are set in `tests/setup.ts` — don't duplicate them
- Prisma JSON fields must be `JSON.stringify()`'d in mock data — match real DB behavior
- One `describe` per module, nested `describe` for method groups

## Examples

- "Write tests for the scoring service"
- "Add tests for the research cache TTL logic"
- "Test the game session state transitions"
- "Write validation tests for the challenge creation schema"
