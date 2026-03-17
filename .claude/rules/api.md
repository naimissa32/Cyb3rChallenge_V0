---
name: api
description: API route standards and ApiResponse<T> format for Cyb3rChallenge
globs: ["app/api/**/*.ts"]
---

# API Standards

## Response Format (Mandatory)

All API routes must return `ApiResponse<T>` from `@/types/api`:

```typescript
// Success
{ success: true, data: T, message?: string }

// Error
{ success: false, error: { code: ApiErrorCode, message: string, details?: unknown } }
```

## Helper Functions

Always use the helpers:

```typescript
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"

// Success
return NextResponse.json(createSuccessResponse(data), { status: 201 })

// Error
return NextResponse.json(
  createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid input", details),
  { status: 400 }
)
```

## Error Codes

```typescript
enum ApiErrorCode {
  VALIDATION_ERROR   // 400
  NOT_FOUND          // 404
  UNAUTHORIZED       // 401
  FORBIDDEN          // 403
  RATE_LIMIT_EXCEEDED // 429
  INTERNAL_ERROR     // 500
}
```

## HTTP Status Conventions

| Scenario | Status |
|----------|--------|
| Success GET | 200 |
| Success POST (created) | 201 |
| Validation error | 400 |
| Unauthorized | 401 |
| Forbidden | 403 |
| Not found | 404 |
| Rate limited | 429 |
| Internal error | 500 |

## Validation Rules

1. **All inputs validated with Zod** — schemas in `lib/validations/`
2. Use `.safeParse()` not `.parse()`
3. Return validation errors with `details: result.error.flatten()`

## Logging

Log errors server-side with route context:
```typescript
console.error("[POST /api/challenges]", error)
```

Never expose stack traces to clients.
