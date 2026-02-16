# Cybersecurity Engineer - Invocation Examples

## Example 1: Security Review of API Endpoint

```
@cybersecurity-engineer Review security of app/api/conversation/route.ts:

Focus areas:
- Input validation and sanitization
- Rate limiting implementation
- Error handling (no sensitive data exposure)
- Authentication/authorization

Check against:
- .cursor/rules/cybersecurity-engineer.md
- MVP_LAUNCH_CHECKLIST.md security section

Report:
- Issues found
- Suggestions for improvement
- Approval status (ready for MVP or needs fixes)
```

## Example 2: Review New Feature for Security

```
@cybersecurity-engineer Review new rate limiting implementation:

Files:
- lib/middleware/rate-limit.ts
- app/api/conversation/route.ts (integration)

Check:
- Rate limiting logic is correct
- No bypass vulnerabilities
- Proper error handling
- No sensitive data in logs

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase 11
```

## Example 3: Pre-Launch Security Audit

```
@cybersecurity-engineer Perform pre-launch security audit:

Review all:
- API endpoints
- Input validation
- Authentication/authorization
- Rate limiting
- Error handling
- Environment variables

Check against MVP_LAUNCH_CHECKLIST.md security section.

Report:
- Critical issues (must fix before launch)
- High priority issues (should fix)
- Medium priority issues (nice to have)
- Overall security status
```
