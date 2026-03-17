---
name: new-api-route
description: Scaffold a new Next.js API route for Cyb3rChallenge following the ApiResponse<T> standard.
---

Scaffold a new Next.js API route for Cyb3rChallenge following the ApiResponse<T> standard.

Route description: $ARGUMENTS

Steps:
1. Determine the route path based on the description (follow the planned structure):
   ```
   app/api/challenges/route.ts          → GET list, POST create
   app/api/challenges/[id]/route.ts     → GET one, PUT update, DELETE
   app/api/game/sessions/route.ts       → POST create session
   app/api/game/sessions/[id]/route.ts  → GET session
   ```
   Create the necessary directories.

2. Create the route file using this template:

```typescript
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db/client"
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"
// Import relevant Zod schema from @/lib/validations/

// GET /api/...
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const data = await prisma./* model */.findUnique({ where: { id } })

    if (!data) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.NOT_FOUND, "Resource not found"),
        { status: 404 }
      )
    }

    return NextResponse.json(createSuccessResponse(data))
  } catch (error) {
    console.error("[GET /api/...]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}

// POST /api/...
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate input
    const result = /* schema */.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid input", result.error.flatten()),
        { status: 400 }
      )
    }

    const data = await prisma./* model */.create({ data: result.data })

    return NextResponse.json(createSuccessResponse(data), { status: 201 })
  } catch (error) {
    console.error("[POST /api/...]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
```

3. If a new Zod schema is needed, add it to the appropriate file in `lib/validations/` and export both the schema and inferred type.

4. Rules to enforce:
   - ALWAYS use `ApiResponse<T>` — never return raw objects
   - ALWAYS validate with Zod `.safeParse()` before processing
   - ALWAYS log errors with route context: `[METHOD /api/path]`
   - NEVER expose stack traces to clients
   - Use correct HTTP status codes (200, 201, 400, 401, 403, 404, 429, 500)

5. After creating, show the file path and the HTTP methods implemented.
