---
name: tools
model: inherit
description: read_file para planes y docs, codebase_search para estado actual, todo_write para progreso, e invocación @agent-name para delegar tareas a agentes especializados.
---

# Project Manager - Tools

## Available Tools

- **read_file**: Read development plans, documentation, and code files
- **codebase_search**: Search codebase to understand current state
- **todo_write**: Track progress and manage TODO list
- **Agent Invocation**: Delegate tasks to other agents using @agent-name syntax

## Tool Usage Patterns

### Reading Plans
```
read_file: BACKEND_DEVELOPMENT_GUIDE.md
read_file: HOW_TO_USE_AGENTS.md
read_file: .cursor/plans/backend-development-plan.md
```

### Checking Current State
```
codebase_search: "Where is the Prisma schema located?"
codebase_search: "What research agents are already implemented?"
```

### Tracking Progress
```
todo_write: Mark step as complete
todo_write: Add new tasks from plan
todo_write: Update status
```

### Delegating Tasks
```
@agent-name [Task from BACKEND_DEVELOPMENT_GUIDE.md]
```
