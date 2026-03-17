---
name: check
description: Run TypeScript type checking and linting for Cyb3rChallenge.
---

Run TypeScript type checking and linting for Cyb3rChallenge.

Execute these checks in order:

1. **TypeScript check** (without emitting files):
   ```bash
   npx tsc --noEmit
   ```
   Report any type errors found.

2. **ESLint check**:
   ```bash
   pnpm lint
   ```
   Report any linting errors or warnings.

3. **Build check** (optional — only if $ARGUMENTS contains "build"):
   ```bash
   pnpm build
   ```

After each check:
- If it passes: report ✅ with "No errors found"
- If it fails: show the errors clearly organized by file
- Suggest fixes for common errors:
  - `any` type → suggest proper typing
  - Missing return type → add explicit annotation
  - Import alias issue → switch to `@/` prefix
  - Unused variable → prefix with `_` or remove
  - Missing dependency in useEffect → add to array

Target: zero TypeScript errors, zero ESLint errors before any commit.

Arguments: $ARGUMENTS
