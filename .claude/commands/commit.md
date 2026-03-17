---
name: commit
description: Create a well-formed git commit following Conventional Commits format for Cyb3rChallenge.
---

Create a well-formed git commit following Conventional Commits format for Cyb3rChallenge.

Steps:
1. Run `git status` and `git diff --staged` to see what's staged
2. If nothing is staged, run `git diff --name-only HEAD` to see modified files and ask which to stage
3. Analyze the changes to determine:
   - **type**: feat | fix | docs | style | refactor | test | chore | perf | ci
   - **scope**: the module/area affected (e.g., challenge-creator, api, database, ui)
   - **subject**: imperative mood, max 50 chars, lowercase after colon, no period
4. Write a commit body if the change is non-trivial (explain WHY, not what)
5. Add footer for issue references (`Closes #N`) if applicable

Format:
```
<type>(<scope>): <subject>

<body — optional, wrap at 72 chars>

<footer — optional>
```

Examples:
```
feat(challenge-creator): add streaming AI response support

fix(gameplay): resolve timer desync in multiplayer sessions

refactor(api): standardize error handling across all routes

chore(deps): upgrade Prisma to v6.0
```

Arguments: $ARGUMENTS

If arguments are provided, use them as hints for the commit message (e.g., issue number, feature name).

Create the commit using heredoc syntax to preserve formatting. Do NOT use `--amend` unless explicitly requested. After committing, show the result with `git log -1 --oneline`.
