# Instrucciones para Commit y Push

## Problema Actual

1. **Error de Vercel**: `pnpm-lock.yaml` desactualizado (next: 16.0.10 vs ^16.1.6)
2. **Cambios pendientes**: Archivos del backend sin commitear

## Solución Paso a Paso

### Paso 1: Actualizar pnpm-lock.yaml

Ejecuta localmente (fuera del sandbox):

```bash
# Actualizar el lockfile para que coincida con package.json
pnpm install

# Verificar que se actualizó
git status
# Deberías ver pnpm-lock.yaml modificado
```

### Paso 2: Agregar todos los cambios

```bash
# Agregar todos los archivos nuevos y modificados
git add -A

# Verificar qué se va a commitear
git status
```

### Paso 3: Commit de cambios del backend

```bash
git commit -m "feat(backend): add backend agents, database schema, and types

- Add 5 backend specialized agents (Backend Architect, Database Specialist, AI/LLM Specialist, Research Agent, WebSocket Specialist)
- Add Prisma schema with 6 tables (Challenge, Question, Option, GameSession, Player, Response)
- Add TypeScript types (challenge, game, api)
- Add Zod validation schemas
- Add database client setup
- Add backend development plan
- Update README with backend agents
- Fix pnpm-lock.yaml to match package.json"
```

### Paso 4: Push a GitHub

```bash
git push origin main
```

## Verificación

Después del push:
1. Vercel debería poder hacer el build correctamente
2. El lockfile actualizado resolverá el error de dependencias
3. Todos los cambios del backend estarán en el repositorio

---

**Nota**: Si no tienes `pnpm` instalado, instálalo primero:
```bash
npm install -g pnpm
```
