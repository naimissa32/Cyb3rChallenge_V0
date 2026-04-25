---
name: git
description: Git conventions for branches and commits in Cyb3rChallenge
globs: []
---

# Git Conventions

## Branch Naming

```
<type>/<scope>/<description>
```

**Types:** `feature`, `fix`, `hotfix`, `refactor`, `docs`, `style`, `test`, `chore`

```bash
# Good
feature/challenge-creator/ai-chat-integration
fix/gameplay/timer-synchronization
docs/agents/add-git-manager-docs

# Bad
feature/new-stuff          # too vague
feat/chat                  # wrong prefix (feat vs feature)
feature/ChallengeCreator   # wrong case
```

## Commit Authorization (MANDATORY)

**NEVER create a git commit without explicit user permission.**

Before running `git commit`:
1. Show the proposed commit message (type, scope, subject, body)
2. Ask: "¿Puedo hacer el commit?"
3. Wait for confirmation before executing

This applies even when the user says "/commit" — present the message first, commit after approval.

## Commit Messages (Conventional Commits)

```
<type>(<scope>): <subject>

<body — optional>

<footer — optional>
```

**Rules:**
- **type**: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `ci`
- **subject**: imperative mood, no period, max 50 chars, lowercase after colon
- **body**: wrap at 72 chars, explain *why* not *what*
- **footer**: `Closes #123`, `BREAKING CHANGE: ...`

**Examples:**
```
feat(challenge-creator): add AI chat integration

- Implement chat interface with message history
- Add real-time challenge preview
- Integrate with AI generation API

Closes #123
```

```
fix(gameplay): resolve timer desync in multiplayer sessions

refactor(api): standardize error handling across all routes

chore(deps): upgrade Prisma to v6.0
```
