# Documentation Policy

## Rule: Minimize Documentation Noise

**Do NOT create explanatory .md files after completing tasks.**

### What to Do Instead

- ✅ **Provide explanations directly in chat** - All explanations, solutions, and guidance should be given in the conversation
- ✅ **Use code comments** - Document code logic inline with comments
- ✅ **Update existing documentation** - If documentation already exists, update it instead of creating new files

### When to Create .md Files

Only create .md files if they are:

1. **Part of the project structure:**
   - `README.md` - Project overview and setup
   - `CONTRIBUTING.md` - Contribution guidelines
   - `CHANGELOG.md` - Version history

2. **Real technical documentation:**
   - Architecture documentation (e.g., `ARCHITECTURE.md`)
   - API documentation (e.g., `API.md`)
   - Database schema documentation
   - Deployment guides

3. **User-facing guides:**
   - Setup instructions for new developers
   - Configuration guides
   - Usage tutorials

### What NOT to Create

❌ **Do NOT create:**
- Temporary solution files (e.g., `SOLUCION_ERROR_X.md`)
- Step-by-step fix guides (e.g., `FIX_TENANT_ERROR.md`)
- Installation troubleshooting (e.g., `PRISMA_7_FIX.md`)
- One-time explanations (e.g., `REVISION_PRISMA_COMPLETA.md`)
- Command reference files (e.g., `COMANDOS_COMPLETOS_PRISMA_7.md`)

These should be explained **directly in chat** instead.

### Examples

**❌ Bad:**
```
After fixing Prisma error, create FIX_PRISMA_ERROR.md with solution
```

**✅ Good:**
```
After fixing Prisma error, explain solution directly in chat:
"The error was caused by... Here's how to fix it: [explanation]"
```

**❌ Bad:**
```
After completing database setup, create PASOS_FINALES_PRISMA.md
```

**✅ Good:**
```
After completing database setup, explain in chat:
"✅ Database setup complete. Next steps: [list in chat]"
```

## Benefits

1. **Reduces clutter** - Keeps project directory clean
2. **Better context** - Explanations are in the conversation where they're needed
3. **Easier to find** - No need to search through many .md files
4. **More interactive** - User can ask follow-up questions immediately

## Enforcement

All agents should follow this policy:
- `@project-manager`
- `@backend-architect`
- `@database-specialist`
- `@research-agent`
- `@ai-llm-specialist`
- And all other agents
