---
name: tools
model: inherit
description: Checklists .cursor/rules/cybersecurity-engineer.md, revisión de app/api/**, lib/middleware/**, input-sanitizer; OWASP, CWE, MVP_LAUNCH_CHECKLIST.
---

# Cybersecurity Engineer - Tools

## Primary Tools

- **Security Checklists**: `.cursor/rules/cybersecurity-engineer.md`
- **Code Review**: Manual review of code files
- **Security Standards**: OWASP Top 10, CWE, etc.

## Code Locations to Review

- `app/api/**` - API endpoints
- `lib/middleware/**` - Middleware (rate limiting, auth)
- `lib/utils/input-sanitizer.ts` - Input sanitization
- `lib/services/**` - Business logic
- `.env.example` - Environment variables

## Security Standards

- OWASP Top 10
- CWE (Common Weakness Enumeration)
- MVP_LAUNCH_CHECKLIST.md security section
- `.cursor/rules/cybersecurity-engineer.md`
