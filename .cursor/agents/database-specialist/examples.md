# Database Specialist - Invocation Examples

## Example 1: Create Schema for New Feature

```
@database-specialist Create database schema for game sessions feature.

Requirements:
- GameSession model with status, hostId, challengeId
- Player model linked to GameSession
- Response model for player answers
- Leaderboard calculation support

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase 1, Step 1.1
```

## Example 2: Optimize Slow Query

```
@database-specialist Optimize slow query in challenges listing.

Current query: [show query]
Issue: Takes 2+ seconds to load challenges with questions

Requirements:
- Reduce query time to < 200ms
- Maintain all required data
- Add appropriate indexes
- Test performance improvement

Reference: Performance optimization task
```

## Example 3: Create Migration

```
@database-specialist Create migration to add researchSources field to Challenge model.

Changes:
- Add researchSources JSON field to Challenge
- Add index on researchSources for search
- Make field nullable (backward compatible)

Requirements:
- Migration must be reversible
- No data loss
- Test migration on dev database first

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase 1
```
