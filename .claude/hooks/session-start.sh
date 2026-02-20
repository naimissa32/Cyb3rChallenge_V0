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
echo "SKILLS (slash commands):"
echo "  /review          — code review of recent changes"
echo "  /commit          — smart conventional commit"
echo "  /check           — TypeScript + ESLint check"
echo "  /audit [scope]   — performance & architecture audit (render|db|realtime|bundle|api|full)"
echo "  /new-component   — scaffold React component"
echo "  /new-hook        — scaffold custom React hook"
echo "  /new-api-route   — scaffold API route (ApiResponse<T>)"
echo "  /new-type        — scaffold TypeScript types + Zod schema"
echo "  /realtime        — scaffold Supabase Realtime subscription"
echo "  /db [action]     — Prisma operations (generate|migrate|studio|status|validate)"
echo ""
echo "AGENTS:"
echo "  frontend-architect    — components, pages, hooks, layouts"
echo "  backend-architect     — API routes, middleware, server actions"
echo "  database-specialist   — Prisma schema, queries, Supabase Realtime"
echo "  ai-challenge-generator — LLM integration, streaming, challenge generation"
echo "  perf-architect        — performance audits, rendering strategy, real-time patterns"
echo "  code-reviewer         — quality, security, TypeScript compliance"
echo "  ui-designer           — dark minimalist design system, Tailwind"
echo "  git-manager           — commits, branches, PRs"
echo ""

# Show modified files if any
if [ "$MODIFIED" -gt "0" ]; then
  echo "MODIFIED FILES:"
  git diff --name-only HEAD 2>/dev/null | sed 's/^/  /'
  echo ""
fi

echo "CLAUDE.md: Read this file for full project context."
echo "============================================"
