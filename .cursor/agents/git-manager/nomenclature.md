# Git Manager - Nomenclature Guide

## Branch Naming

### Format
```
<type>/<scope>/<description>
```

### Type Prefixes
- `feature/` - New features or functionality
- `fix/` - Bug fixes
- `hotfix/` - Urgent production fixes
- `refactor/` - Code refactoring
- `docs/` - Documentation updates
- `style/` - Code style changes
- `test/` - Adding or updating tests
- `chore/` - Maintenance tasks

### Scope Examples
- Component: `challenge-creator`, `game-lobby`, `navbar`
- Feature area: `auth`, `gameplay`, `challenges`
- Page/route: `create-challenge`, `challenges`, `game-play`

### Description Guidelines
- Use kebab-case (lowercase with hyphens)
- Be descriptive but concise
- Avoid abbreviations unless widely understood
- Use action verbs when appropriate

### Good Examples
```
feature/challenge-creator/ai-chat-integration
feature/gameplay/war-room-experience
fix/gameplay/timer-synchronization
fix/auth/session-expiration
refactor/components/extract-shared-logic
docs/agents/add-git-manager-docs
hotfix/gameplay/critical-timer-bug
test/challenge-creator/add-chat-tests
```

### Bad Examples
```
feature/new-stuff          ❌ Too vague
fix/bug                   ❌ Not descriptive
feat/chat                 ❌ Wrong type prefix
feature/ChallengeCreator   ❌ Wrong case
feature/challenge creator  ❌ Spaces not allowed
```

## Commit Message Nomenclature

### Format
```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type Prefixes
- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation
- `style` - Code style (formatting)
- `refactor` - Code refactoring
- `test` - Tests
- `chore` - Maintenance
- `perf` - Performance
- `ci` - CI/CD changes

### Scope Examples
- Component name: `challenge-creator`, `game-lobby`
- Feature area: `auth`, `gameplay`, `ui`
- Page/route: `create-challenge`, `challenges`

### Subject Guidelines
- Use imperative mood ("Add" not "Added")
- No period at the end
- First letter lowercase
- Maximum 50 characters
- Be specific and clear

### Body Guidelines
- Explain what and why, not how
- Wrap at 72 characters
- Use bullet points for multiple changes
- Reference issues when applicable

### Footer Guidelines
- Reference issues: `Closes #123`, `Refs #456`
- Breaking changes: `BREAKING CHANGE: <description>`
- Co-authors: `Co-authored-by: Name <email>`

### Good Examples
```
feat(challenge-creator): add AI chat integration

- Implement chat interface with message history
- Add real-time challenge preview
- Integrate with AI generation API

Closes #123

fix(gameplay): resolve timer synchronization issue

The timer was not syncing correctly across multiple players.
Fixed by implementing proper WebSocket event handling.

Refs #456

docs(agents): add git manager documentation

Created comprehensive documentation for Git management workflow,
including branch naming, commit conventions, and PR templates.
```

### Bad Examples
```
Added chat feature          ❌ Wrong mood, no type/scope
fix: bug fix                ❌ Too vague
feat(ChallengeCreator): ... ❌ Wrong case
feat(chat): Added new chat   ❌ Wrong mood, too generic
```

## Pull Request Nomenclature

### PR Title Format
```
<type>(<scope>): <description>
```

### Title Guidelines
- Follow conventional commit format
- Be clear and descriptive
- Keep under 72 characters if possible
- Use present tense

### Good Examples
```
feat(challenge-creator): add AI chat integration
fix(gameplay): resolve timer synchronization issue
refactor(components): extract shared challenge logic
docs(agents): add git manager documentation
```

### Bad Examples
```
New feature                 ❌ No type/scope
Fixed bug                   ❌ Too vague
Chat                        ❌ Incomplete
feat: Added chat            ❌ Wrong mood
```

## PR Description Structure

### Required Sections
1. **Description**: What and why
2. **Type**: Feature, Fix, Refactor, etc.
3. **Changes Made**: List of changes
4. **Testing**: How tested
5. **Screenshots**: Visual proof (if UI)
6. **Checklist**: Pre-merge items

### Template
```markdown
## Description
[Clear description of what was changed and why]

## Type
- [ ] Feature
- [ ] Fix
- [ ] Refactor
- [ ] Docs
- [ ] Style
- [ ] Test
- [ ] Chore

## Changes Made
- [Specific change 1]
- [Specific change 2]
- [Specific change 3]

## Testing
- [ ] Tested locally
- [ ] Tested on staging
- [ ] Unit tests added/updated
- [ ] Integration tests pass

## Screenshots
[If UI changes, add screenshots]

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex logic
- [ ] Documentation updated
- [ ] No new warnings/errors
- [ ] Tests pass
- [ ] Responsive design verified
- [ ] Accessibility checked
```

## Comment Nomenclature

### PR Comments
- **Questions**: "Could you clarify...?"
- **Suggestions**: "Consider using...", "Maybe we could..."
- **Approvals**: "Looks good!", "Approved"
- **Blockers**: "This needs to be fixed before merging"

### Commit Comments
- Follow conventional commit format
- Reference related commits if needed
- Explain reasoning for changes

## Examples by Scenario

### New Feature
**Branch**: `feature/challenge-creator/ai-chat-integration`
**Commits**:
```
feat(chat): add message history component
feat(chat): integrate AI API for challenge generation
feat(chat): add real-time challenge preview
```
**PR Title**: `feat(challenge-creator): add AI chat integration`

### Bug Fix
**Branch**: `fix/gameplay/timer-sync-issue`
**Commit**: `fix(gameplay): resolve timer synchronization`
**PR Title**: `fix(gameplay): resolve timer synchronization issue`

### Refactoring
**Branch**: `refactor/components/extract-shared-logic`
**Commit**: `refactor(components): extract shared challenge logic`
**PR Title**: `refactor(components): extract shared challenge logic`
