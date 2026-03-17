---
name: review
description: Run a thorough code review of the changes in this session or the specified files.
---

Run a thorough code review of the changes in this session or the specified files.

If $ARGUMENTS is provided, review those specific files. Otherwise, review all files modified in the current session by running:
```bash
git diff --name-only HEAD
git diff --name-only --staged
```

For each file, check:

**TypeScript**
- No `any` types (use `unknown` or proper types)
- All exported functions have explicit return type annotations
- `type` imports used for type-only imports
- No TypeScript violations that would fail strict mode

**Security**
- API routes validate inputs with Zod `.safeParse()` before use
- No secrets or credentials in code
- No XSS risks (`dangerouslySetInnerHTML` etc.)
- No sensitive data in API responses or logs
- No `console.log` statements

**API Standards**
- All routes return `ApiResponse<T>` using `createSuccessResponse()` / `createErrorResponse()`
- Correct HTTP status codes
- Errors logged server-side with route context

**React/Next.js**
- `"use client"` only when strictly needed
- No missing useEffect dependency arrays
- Loading, error, and empty states handled
- No prop drilling beyond 2 levels

**Design System**
- Only `green-500` accent used
- `@/` alias (never relative `../../` imports)
- `cn()` for conditional classes
- `font-mono` headings, `font-sans` body
- Mobile-first responsive

**Code Quality**
- No dead code
- No duplicate logic
- Kebab-case files, PascalCase components
- Boolean props with `is/has/can` prefix

Report findings as:
🔴 **Critical** (must fix before merging)
🟡 **Warning** (should fix)
🔵 **Suggestion** (consider improving)

Include file:line references for each finding.
