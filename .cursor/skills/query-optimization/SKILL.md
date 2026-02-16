---
name: query-optimization
description: Optimizar queries de base de datos, resolver N+1 queries, mejorar performance. Usar cuando queries sean lentas o haya problemas de performance.
---

# Query Optimization

Optimiza queries de base de datos para mejorar performance y resolver problemas comunes como N+1 queries.

## When to Use

- Cuando queries toman más de 200ms
- Al identificar N+1 query problems
- Para optimizar queries frecuentemente ejecutadas
- Al agregar índices para mejorar performance

## Instructions

### Optimization Process

1. **Identify Slow Queries**
   - Usar Prisma query logging
   - Medir tiempo de ejecución
   - Identificar queries problemáticas

2. **Analyze Bottlenecks**
   - Missing indexes
   - N+1 queries
   - Unnecessary includes
   - Large result sets

3. **Implement Solutions**
   - Agregar índices apropiados
   - Usar `select` en lugar de `include`
   - Implementar paginación
   - Batch queries para evitar N+1

4. **Measure Improvement**
   - Re-ejecutar queries
   - Comparar tiempos de ejecución
   - Monitorear en producción

### Common Patterns

**N+1 Query Problem:**
```typescript
// ❌ Bad: N+1 queries
const challenges = await prisma.challenge.findMany()
for (const challenge of challenges) {
  const questions = await prisma.question.findMany({
    where: { challengeId: challenge.id }
  })
}

// ✅ Good: Batch query
const challenges = await prisma.challenge.findMany()
const challengeIds = challenges.map(c => c.id)
const questions = await prisma.question.findMany({
  where: { challengeId: { in: challengeIds } }
})
```

**Select vs Include:**
```typescript
// ✅ Use select for specific fields (faster)
const challenge = await prisma.challenge.findUnique({
  where: { id },
  select: {
    id: true,
    title: true,
    questions: { select: { id: true, text: true } }
  }
})
```

### Best Practices

- **Index Foreign Keys**: Siempre indexar foreign keys
- **Compound Indexes**: Para queries que filtran múltiples campos
- **Pagination**: Implementar paginación para listas grandes
- **Select Specific Fields**: Usar `select` cuando sea posible
- **Batch Queries**: Agrupar queries relacionadas

### Dependencies

- **Requires**: `@database-schema` (para modificar schemas)
- **Used by**: `database-specialist`

### Tools

- Prisma ORM
- PostgreSQL query analyzer
- Performance monitoring tools

### Error Handling

- Validar que índices no rompan queries existentes
- Probar optimizaciones en desarrollo primero
- Monitorear performance después de cambios
- Revertir si hay problemas
