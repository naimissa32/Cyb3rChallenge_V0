---
name: git-workflow
description: Gestionar Git workflow, crear commits, branches, PRs siguiendo convenciones. Usar cuando se necesite hacer commits o gestionar versiones.
---

# Git Workflow

Gestiona Git workflow siguiendo convenciones y mejores prácticas.

## When to Use

- Al crear commits
- Para gestionar branches
- Cuando se crean Pull Requests
- Al hacer releases

## Instructions

### Commit Process

1. **Conventional Commits**
   ```
   feat(scope): description
   fix(scope): description
   refactor(scope): description
   docs(scope): description
   ```

2. **Commit Message Format**
   ```
   feat(phase-1): Complete database schema setup
   
   - Add Prisma schema with all required models
   - Configure environment variables
   - Generate Prisma client
   - Create TypeScript types and Zod schemas
   
   Refs: BACKEND_DEVELOPMENT_GUIDE.md Phase 1, Steps 1.1-1.4
   ```

3. **Branch Strategy**
   - `main`: Production
   - `develop`: Development
   - `feature/`: Features
   - `fix/`: Bug fixes

### Best Practices

- **Conventional Commits**: Seguir formato estándar
- **Descriptive Messages**: Mensajes claros y descriptivos
- **Atomic Commits**: Un commit por cambio lógico
- **Reference Plans**: Referenciar plan de desarrollo cuando aplica
- **Review Before Push**: Revisar cambios antes de push

### Dependencies

- **None**: Skill independiente
- **Used by**: Todos los agentes que hacen commits

### Tools

- Git
- GitHub
- Conventional commits
- Branch protection rules

### Error Handling

- Validar que commits sigan convenciones
- Verificar que no se commiteen secrets
- Asegurar que branches estén actualizados
- Manejar conflictos apropiadamente
