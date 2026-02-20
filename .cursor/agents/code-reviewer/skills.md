---
name: skills
model: inherit
description: code-review, best-practices, consistency-check, code-optimization y security-review (colaborativo). Para revisión general tras fases o antes de commit.
---

# Code Reviewer Skills

This agent has the following skills:

## Core Skills

1. **@code-review** (Primary)
   - Location: `.cursor/skills/code-review/SKILL.md`
   - Description: Comprehensive code review for quality, best practices, consistency, and optimization
   - Used for: General code review after phases

2. **@best-practices** (Primary)
   - Location: `.cursor/skills/best-practices/SKILL.md`
   - Description: Verify code follows TypeScript, Next.js, React, and project best practices
   - Used for: Ensuring code quality and maintainability

3. **@consistency-check** (Primary)
   - Location: `.cursor/skills/consistency-check/SKILL.md`
   - Description: Verify consistency with previous phases and project architecture
   - Used for: Maintaining project coherence

4. **@code-optimization** (Primary)
   - Location: `.cursor/skills/code-optimization/SKILL.md`
   - Description: Identify optimization opportunities in code, queries, and API calls
   - Used for: Performance and efficiency improvements

5. **@security-review** (Collaborative)
   - Location: `.cursor/skills/security-review/SKILL.md`
   - Description: Review security aspects (collaborates with @cybersecurity-engineer)
   - Used for: Security verification

## Skill Usage

- **@code-review**: Applied to all code reviews
- **@best-practices**: Applied when checking code quality
- **@consistency-check**: Applied when verifying alignment with project
- **@code-optimization**: Applied when reviewing performance-critical code
- **@security-review**: Applied in collaboration with @cybersecurity-engineer

## Invocation

Skills are automatically detected by Cursor. To explicitly invoke:

```
@code-reviewer Review code using @code-review @best-practices @consistency-check
```
