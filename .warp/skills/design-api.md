---
name: design-api
description: Create or modify Next.js API routes following the project's ApiResponse pattern, auth, validation, and error handling.
---

# Design API Route

## Instructions

1. Determine the route path following RESTful conventions:
   - Collections: `app/api/{resource}/route.ts` → GET (list), POST (create)
   - Items: `app/api/{resource}/[id]/route.ts` → GET, PUT, DELETE
   - Actions: `app/api/{resource}/[id]/{action}/route.ts` → POST

2. Create the route file with this structure:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { getCurrentUser } from '@/lib/middleware/auth'
import { logger, LogCategory } from '@/lib/utils/logger'
import { yourSchema } from '@/lib/validations/{resource}'
import type { YourType } from '@/types/{resource}'

export async function POST(request: NextRequest) {
  try {
    // 1. Auth (if required)
    const { user, error: authError } = await getCurrentUser()
    if (authError || !user) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.UNAUTHORIZED, 'Authentication required'),
        { status: 401 }
      )
    }

    // 2. Parse + validate input
    const body = await request.json()
    const parsed = yourSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, 'Invalid input', parsed.error.flatten()),
        { status: 400 }
      )
    }

    // 3. Business logic (Prisma queries)
    const result = await prisma.yourModel.create({ data: parsed.data })

    // 4. Return success
    return NextResponse.json(
      createSuccessResponse(result, 'Created successfully'),
      { status: 201 }
    )
  } catch (error) {
    logger.error(LogCategory.API, '{route_name}', 'Failed', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, 'Internal error',
        error instanceof Error ? error.message : String(error)),
      { status: 500 }
    )
  }
}
```

3. For routes with dynamic params (`[id]`):

```typescript
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  // ... use id
}
```

4. Create or update the Zod validation schema in `lib/validations/{resource}.ts`:

```typescript
import { z } from 'zod'

export const resourceCreateSchema = z.object({
  field: z.string().min(1),
})
export type ResourceCreateInput = z.infer<typeof resourceCreateSchema>
```

5. Add corresponding types to `types/{resource}.ts` if needed.

6. Test the route — write integration tests in `tests/integration/`.

## HTTP Status Codes

- `200` — Success (GET, PUT)
- `201` — Created (POST)
- `204` — No content (DELETE)
- `400` — Validation error
- `401` — Unauthorized
- `403` — Forbidden
- `404` — Not found
- `429` — Rate limited
- `500` — Internal error

## Key Rules

- Every route returns `ApiResponse<T>` — never raw JSON
- Always validate with Zod before touching the database
- Use `safeParse` (not `parse`) to avoid throwing on validation errors
- Prisma JSON fields: `JSON.stringify()` on write, `JSON.parse()` on read
- Log errors with `logger.error(LogCategory.API, ...)` — never `console.log`
- `getCurrentUser()` from `@/lib/middleware/auth` for auth checks
- For paginated lists: accept `limit` (default 50) and `offset` (default 0) query params

## Examples

- "Create an API route for publishing a challenge"
- "Add a DELETE endpoint for game sessions"
- "Add pagination to the challenges list endpoint"
