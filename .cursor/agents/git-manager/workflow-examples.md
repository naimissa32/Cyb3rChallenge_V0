# Git Manager - Workflow Examples

## Example 1: Creating a New Feature

### Scenario
Adding AI chat integration to the challenge creator.

### Steps

1. **Create Branch**
   ```bash
   git checkout -b feature/challenge-creator/ai-chat-integration
   ```

2. **Make Commits**
   ```bash
   git commit -m "feat(chat): add message history component"
   git commit -m "feat(chat): integrate AI API for challenge generation"
   git commit -m "feat(chat): add real-time challenge preview"
   ```

3. **Push Branch**
   ```bash
   git push origin feature/challenge-creator/ai-chat-integration
   ```

4. **Create Pull Request**
   - **Title**: `feat(challenge-creator): add AI chat integration`
   - **Description**: Use PR template with all sections filled
   - **Labels**: `feature`, `enhancement`
   - **Reviewers**: Assign appropriate reviewers

### PR Description Example
```markdown
## Description
Adds AI chat integration to the challenge creator page, allowing users to interact with the AI agent to create personalized challenges through natural language conversation.

## Type
- [x] Feature
- [ ] Fix
- [ ] Refactor

## Changes Made
- Created `ChallengeChat` component with message history
- Implemented real-time challenge preview
- Added AI API integration
- Created loading states and error handling
- Added smooth animations for message transitions

## Testing
- [x] Tested chat interface with various inputs
- [x] Verified challenge preview updates correctly
- [x] Tested error handling for API failures
- [x] Verified responsive design on mobile devices
- [x] Tested with slow network conditions

## Screenshots
[Add screenshots showing chat interface]

## Checklist
- [x] Code follows project style guidelines
- [x] Self-review completed
- [x] Comments added for complex logic
- [x] Documentation updated
- [x] No new warnings or errors
- [x] Responsive design verified
- [x] Accessibility checked
```

## Example 2: Fixing a Bug

### Scenario
Timer synchronization issue in gameplay.

### Steps

1. **Create Branch**
   ```bash
   git checkout -b fix/gameplay/timer-sync-issue
   ```

2. **Make Commit**
   ```bash
   git commit -m "fix(gameplay): resolve timer synchronization issue

   The timer was not syncing correctly across multiple players.
   Fixed by implementing proper WebSocket event handling and
   adding debounce logic to prevent race conditions.

   Refs #456"
   ```

3. **Push and Create PR**
   - **Title**: `fix(gameplay): resolve timer synchronization issue`
   - **Description**: Explain the bug, the fix, and testing steps
   - **Labels**: `bug`, `fix`

### PR Description Example
```markdown
## Description
Fixes timer synchronization issue where the countdown timer was not properly syncing across all players in a game session.

## Type
- [ ] Feature
- [x] Fix
- [ ] Refactor

## Changes Made
- Fixed WebSocket event handling for timer updates
- Added debounce logic to prevent race conditions
- Improved timer state management
- Added error handling for connection issues

## Testing
- [x] Tested with 2+ players simultaneously
- [x] Verified timer syncs correctly on all devices
- [x] Tested with network interruptions
- [x] Verified timer accuracy

## Checklist
- [x] Code follows project style guidelines
- [x] Self-review completed
- [x] No new warnings or errors
- [x] Tests pass
```

## Example 3: Refactoring

### Scenario
Extracting shared challenge logic into reusable components.

### Steps

1. **Create Branch**
   ```bash
   git checkout -b refactor/components/extract-shared-logic
   ```

2. **Make Commits**
   ```bash
   git commit -m "refactor(components): extract shared challenge logic

   - Created ChallengeCard component
   - Extracted common challenge display logic
   - Updated all challenge views to use new component"
   ```

3. **Push and Create PR**
   - **Title**: `refactor(components): extract shared challenge logic`
   - **Description**: Explain what was refactored and why

## Example 4: Documentation Update

### Scenario
Adding documentation for new agent system.

### Steps

1. **Create Branch**
   ```bash
   git checkout -b docs/agents/add-git-manager-docs
   ```

2. **Make Commit**
   ```bash
   git commit -m "docs(agents): add git manager documentation

   - Created git-manager rules and prompts
   - Added branch naming conventions
   - Documented PR template structure
   - Added workflow examples"
   ```

## Example 5: Hotfix

### Scenario
Critical security issue that needs immediate fix.

### Steps

1. **Create Branch from main**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b hotfix/auth/session-expiration
   ```

2. **Make Commit**
   ```bash
   git commit -m "hotfix(auth): fix session expiration vulnerability

   Fixed critical issue where sessions were not properly expiring,
   potentially allowing unauthorized access.

   BREAKING CHANGE: Session timeout reduced from 24h to 8h"
   ```

3. **Push and Create PR**
   - **Title**: `hotfix(auth): fix session expiration vulnerability`
   - **Description**: Mark as urgent, explain security implications
   - **Labels**: `hotfix`, `security`, `urgent`

4. **Fast-track Review and Merge**
   - Request immediate review
   - Merge to main immediately after approval
   - Merge back to develop branch

## Comment Examples

### Constructive Feedback
```markdown
**Suggestion**: Consider extracting the timer logic into a custom hook for better reusability.

**Location**: `components/gameplay/timer.tsx:45-60`

**Reason**: This logic is used in multiple places and extracting it would reduce duplication.
```

### Approval
```markdown
✅ Looks good! The implementation is clean and follows our design principles. 

One minor suggestion: Consider adding a loading state for the initial challenge fetch, but this can be addressed in a follow-up PR if needed.

Approved!
```

### Request Changes
```markdown
⚠️ **Request Changes**

The timer implementation needs a few adjustments before merging:

1. **Line 45**: Add error handling for WebSocket disconnections
2. **Line 78**: Consider using `useCallback` to prevent unnecessary re-renders
3. **Line 92**: Add unit tests for the timer logic

Once these are addressed, I'll approve!
```

## Best Practices

### Branch Management
- Always create branches from the latest `main` or `develop`
- Keep branches focused on a single feature/fix
- Delete merged branches after merging
- Update branches regularly with latest changes

### Commit Strategy
- Make atomic commits (one logical change per commit)
- Write clear, descriptive commit messages
- Reference issues/tickets when applicable
- Use conventional commit format

### PR Strategy
- Create PRs early for feedback (draft PRs)
- Keep PRs focused and reasonably sized
- Update PR descriptions as changes are made
- Respond to comments promptly
- Mark PRs as ready for review when complete

### Review Process
- Review your own PR before requesting review
- Address all comments before requesting re-review
- Be open to feedback and suggestions
- Thank reviewers for their time
