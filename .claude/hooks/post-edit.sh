#!/bin/bash
# Cyb3rChallenge — PostToolUse hook: fires after Write or Edit tool calls
# Checks: Prisma schema changes → remind to regenerate client

FILE=$(echo "$CLAUDE_TOOL_INPUT" | python3 -c "
import sys, json
try:
    d = json.load(sys.stdin)
    print(d.get('file_path', ''))
except Exception:
    print('')
" 2>/dev/null)

if [[ -z "$FILE" ]]; then
  exit 0
fi

# If Prisma schema was modified, remind to regenerate client
if [[ "$FILE" == *"schema.prisma" ]]; then
  echo ""
  echo "⚠️  prisma/schema.prisma was modified."
  echo "   Run: npx prisma generate"
  echo "   Then: npx prisma migrate dev --name <describe-change>"
  echo ""
fi

# If a new file was created in app/api/, check it follows ApiResponse<T>
if [[ "$FILE" == */api/*.ts && "$FILE" != *"node_modules"* ]]; then
  if ! grep -q "createSuccessResponse\|createErrorResponse" "$FILE" 2>/dev/null; then
    echo ""
    echo "⚠️  API route missing ApiResponse<T> helpers."
    echo "   Import from: @/types/api"
    echo "   Use: createSuccessResponse(data) | createErrorResponse(code, msg)"
    echo ""
  fi
fi
