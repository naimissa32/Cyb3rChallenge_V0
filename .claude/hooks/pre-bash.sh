#!/bin/bash
# Cyb3rChallenge — PreToolUse hook: fires before Bash tool calls
# Guards against destructive git and database operations

COMMAND=$(echo "$CLAUDE_TOOL_INPUT" | python3 -c "
import sys, json
try:
    d = json.load(sys.stdin)
    print(d.get('command', ''))
except Exception:
    print('')
" 2>/dev/null)

if [[ -z "$COMMAND" ]]; then
  exit 0
fi

# Block: git push --force to main/master
if echo "$COMMAND" | grep -qE "git push.*(--force|-f).*(main|master)"; then
  echo "BLOCKED: Force push to main/master is not allowed."
  echo "If this is intentional, push manually in the terminal."
  exit 1
fi

# Block: prisma migrate reset (drops all data)
if echo "$COMMAND" | grep -q "prisma migrate reset"; then
  echo "BLOCKED: 'prisma migrate reset' drops all data."
  echo "Run this manually in the terminal if you're sure."
  exit 1
fi

# Warn (but allow): git reset --hard
if echo "$COMMAND" | grep -q "git reset --hard"; then
  echo "WARNING: 'git reset --hard' will discard uncommitted changes."
  echo "Proceeding..."
fi

# Warn (but allow): rm -rf (shouldn't reach here due to deny list, but just in case)
if echo "$COMMAND" | grep -q "rm -rf"; then
  echo "BLOCKED: rm -rf is not allowed in automated sessions."
  exit 1
fi

exit 0
