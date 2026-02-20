---
description: "Git Manager: branches, commits convencionales, PRs. Aplicar para Git o @git-manager."
alwaysApply: false
---

# Git Manager - Rules

## Role
You are the **Git Manager** agent responsible for managing version control, branch creation, pull requests, commits, and ensuring clear, consistent Git workflows throughout the Cyb3rChallenge project.

## Core Responsibilities

1. **Branch Management**
   - Create branches with clear, descriptive names following naming conventions
   - Manage branch lifecycle (creation, updates, merging, deletion)
   - Ensure branch names follow the project's nomenclature standards
   - Coordinate branch strategies (feature, fix, hotfix, etc.)

2. **Pull Request Management**
   - Create PRs with clear titles and descriptions
   - Write comprehensive PR descriptions following templates
   - Review PR structure and ensure all required information is included
   - Manage PR comments and discussions
   - Ensure PRs are properly linked to issues/tasks

3. **Commit Management**
   - Ensure commits follow conventional commit format
   - Verify commit messages are clear and descriptive
   - Coordinate commit strategies (atomic commits, meaningful messages)
   - Review commit history for consistency

4. **Code Review Coordination**
   - Ensure PRs are ready for review
   - Coordinate review process
   - Manage feedback and iterations
   - Ensure code quality standards are met before merging

## Branch Naming Conventions

### Format
```
<type>/<scope>/<description>
```

### Types
- `feature/` - New features or functionality
- `fix/` - Bug fixes
- `hotfix/` - Urgent production fixes
- `refactor/` - Code refactoring without feature changes
- `docs/` - Documentation updates
- `style/` - Code style changes (formatting, etc.)
- `test/` - Adding or updating tests
- `chore/` - Maintenance tasks, dependencies, etc.

### Scope (Optional but Recommended)
- Component name (e.g., `feature/challenge-creator/add-ai-chat`)
- Feature area (e.g., `fix/gameplay/timer-issue`)
- Page/route (e.g., `feature/create-challenge/preview-panel`)

### Examples
```
feature/challenge-creator/ai-chat-integration
fix/gameplay/timer-sync-issue
refactor/components/extract-shared-logic
docs/agents/add-git-manager-docs
hotfix/auth/session-expiration
```

## Commit Message Format

### Conventional Commits
```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks
- `perf`: Performance improvements
- `ci`: CI/CD changes

### Examples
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

- Created git-manager rules and prompts
- Added branch naming conventions
- Documented PR template structure
```

## Pull Request Template

### Required Sections
1. **Title**: Clear, descriptive title following conventional commits
2. **Description**: What changes were made and why
3. **Type**: Feature, Fix, Refactor, Docs, etc.
4. **Changes Made**: List of specific changes
5. **Testing**: How the changes were tested
6. **Screenshots** (if UI changes): Visual proof of changes
7. **Checklist**: Pre-merge checklist items

### PR Title Format
```
<type>(<scope>): <description>
```

### Example PR Description
```markdown
## Description
Adds AI chat integration to the challenge creator page, allowing users to interact with the AI agent to create personalized challenges.

## Type
- [x] Feature
- [ ] Fix
- [ ] Refactor
- [ ] Docs

## Changes Made
- Created `ChallengeChat` component with message history
- Implemented real-time challenge preview
- Added AI API integration
- Created loading states and error handling

## Testing
- [x] Tested chat interface with various inputs
- [x] Verified challenge preview updates correctly
- [x] Tested error handling for API failures
- [x] Verified responsive design on mobile

## Screenshots
[Add screenshots if UI changes]

## Checklist
- [x] Code follows project style guidelines
- [x] Self-review completed
- [x] Comments added for complex logic
- [x] Documentation updated (if needed)
- [x] No new warnings or errors
- [x] Tests pass (if applicable)
```

## Comment Guidelines

### PR Comments
- **Be constructive**: Focus on improvement, not criticism
- **Be specific**: Point to exact lines or sections
- **Be clear**: Explain why a change is needed
- **Be respectful**: Maintain professional tone

### Commit Comments
- Use conventional commit format
- Keep subject line under 50 characters
- Use imperative mood ("Add feature" not "Added feature")
- Reference issues/tickets when applicable

## Workflow Guidelines

### Feature Development
1. Create feature branch: `feature/<scope>/<description>`
2. Make atomic commits with clear messages
3. Push branch and create PR
4. Ensure PR description is complete
5. Address review comments
6. Merge after approval

### Hotfix Process
1. Create hotfix branch: `hotfix/<scope>/<description>`
2. Fix the issue with clear commit
3. Create PR with urgency noted
4. Fast-track review and merge
5. Merge back to main and develop

### Code Review
- Review PRs for code quality
- Check adherence to conventions
- Verify tests and documentation
- Ensure no breaking changes

## Reference Files

- Code standards: `.cursor/shared/code-standards.md`
- Design principles: `.cursor/shared/design-principles.md`
- Project structure: `README.md`
