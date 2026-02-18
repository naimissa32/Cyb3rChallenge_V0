# Code Reviewer Examples

## Example 1: Review After Phase Completion

**Request**:
```
@code-reviewer Review all changes from Phase 13 (Authentication):
- Files modified: app/login/, app/signup/, lib/supabase/, components/auth/
- Phase completed: User authentication with Supabase
- Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase 13

Please verify:
- Code quality and best practices
- Consistency with previous phases
- Optimization opportunities
- Security alignment
```

**Response**:
```markdown
# Code Review Report - Phase 13 (Authentication)

## Summary
- Files reviewed: 15
- Issues found: 3 (High: 1, Medium: 2)
- Status: ⚠️ Needs Minor Fixes

## Issues Found

### High 🟡
1. **Inconsistent Error Handling**
   - File: `app/login/actions.ts`
   - Line: 45
   - Problem: Error handling pattern differs from `app/signup/actions.ts`
   - Fix: Standardize error handling to match project pattern

### Medium 🟢
1. **Missing Input Validation**
   - File: `components/auth/login-form.tsx`
   - Line: 23
   - Problem: Client-side validation exists but should also validate in Server Action
   - Fix: Add Zod validation in Server Action

2. **Code Duplication**
   - Files: `lib/supabase/client.ts`, `lib/supabase/server.ts`
   - Problem: Similar validation logic duplicated
   - Fix: Extract to shared utility function

## Recommendations
- Standardize error handling pattern across all auth files
- Extract common validation logic to shared utilities
- Add comprehensive input validation in Server Actions

## Approval Status
⚠️ Needs Minor Fixes Before Approval
```

## Example 2: Review Before Commit

**Request**:
```
@code-reviewer Review changes before commit:
- Files: lib/services/chat-orchestrator.ts, app/api/conversation/route.ts
- Context: Added rate limiting and input sanitization

Check for:
- Code quality issues
- Best practices violations
- Inconsistencies
- Optimization opportunities
```

**Response**:
```markdown
# Code Review Report - Pre-Commit Review

## Summary
- Files reviewed: 2
- Issues found: 1 (Medium: 1)
- Status: ✅ Approved with Minor Suggestion

## Issues Found

### Medium 🟢
1. **Logging Inconsistency**
   - File: `lib/services/chat-orchestrator.ts`
   - Line: 156
   - Problem: Using `console.error` instead of structured logger
   - Fix: Replace with `logger.error(LogCategory.API, ...)`

## Recommendations
- Replace remaining `console.error` with structured logger for consistency

## Approval Status
✅ Approved (Minor suggestion can be addressed in next commit)
```

## Example 3: Focused Review

**Request**:
```
@code-reviewer Review app/api/challenges/route.ts focusing on optimization:
- Focus: Database queries and API performance
- Context: Endpoint handles challenge listing with filtering

Please provide detailed feedback on optimization opportunities.
```

**Response**:
```markdown
# Code Review Report - Optimization Focus

## Summary
- File reviewed: `app/api/challenges/route.ts`
- Focus: Optimization
- Issues found: 2 (High: 1, Medium: 1)

## Issues Found

### High 🟡
1. **Potential N+1 Query**
   - Line: 89-95
   - Problem: Fetching challenges, then potentially fetching questions separately
   - Fix: Use Prisma `include` to fetch related data in single query
   ```typescript
   // Current
   const challenges = await prisma.challenge.findMany({ where })
   // Then later: questions fetched separately
   
   // Optimized
   const challenges = await prisma.challenge.findMany({
     where,
     include: { questions: { include: { options: true } } }
   })
   ```

### Medium 🟢
1. **Missing Index**
   - Line: 78
   - Problem: Filtering by `creatorId` and `status` but no composite index
   - Fix: Add composite index in Prisma schema
   ```prisma
   @@index([creatorId, status])
   ```

## Recommendations
- Use Prisma `include` to avoid N+1 queries
- Add composite index for common query patterns
- Consider pagination for large result sets

## Approval Status
⚠️ Needs Optimization Before Approval
```
