#!/bin/bash
# Cyb3rChallenge — Claude Code Session Start Hook
# Injects project context after context compaction

BRANCH=$(git branch --show-current 2>/dev/null || echo "unknown")
LAST_COMMIT=$(git log -1 --pretty=format:"%h %s" 2>/dev/null || echo "no commits")
MODIFIED=$(git diff --name-only HEAD 2>/dev/null | wc -l | tr -d ' ')
STAGED=$(git diff --name-only --staged 2>/dev/null | wc -l | tr -d ' ')

echo "============================================"
echo "  CYBERCHALLENGE DEV SESSION"
echo "============================================"
echo ""
echo "Branch:       $BRANCH"
echo "Last commit:  $LAST_COMMIT"
echo "Modified:     $MODIFIED file(s) | Staged: $STAGED file(s)"
echo ""
echo "STACK: Next.js 16+ | React 19 | TypeScript (strict) | Tailwind v4 | Supabase"
echo ""
echo "KEY CONVENTIONS:"
echo "  - API responses: ApiResponse<T> (createSuccessResponse / createErrorResponse)"
echo "  - Imports: always @/ alias, never relative paths"
echo "  - Types: no 'any', use 'unknown' + narrowing"
echo "  - Styling: green-500 accent sparingly, font-mono headings"
echo "  - Commits: Conventional Commits (feat/fix/refactor/docs/chore)"
echo ""
echo "AVAILABLE COMMANDS:"
echo "  /review          — code review of recent changes"
echo "  /commit          — smart conventional commit"
echo "  /new-component   — scaffold React component"
echo "  /new-api-route   — scaffold API route"
echo "  /check           — TypeScript + ESLint check"
echo "  /db [action]     — Prisma database operations"
echo ""
echo "AGENTS: frontend-architect | backend-architect | database-specialist"
echo "        ai-challenge-generator | code-reviewer | ui-designer | git-manager"
echo ""

# Show modified files if any
if [ "$MODIFIED" -gt "0" ]; then
  echo "MODIFIED FILES:"
  git diff --name-only HEAD 2>/dev/null | sed 's/^/  /'
  echo ""
fi

echo "CLAUDE.md: Read this file for full project context."
echo "============================================"
