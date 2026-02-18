---
name: code-optimization
description: Identificar oportunidades de optimización en código, queries, y llamadas a APIs para mejorar performance y eficiencia.
---

# Code Optimization

Identifica oportunidades de optimización en código, queries de base de datos, y llamadas a APIs para mejorar performance y eficiencia.

## When to Use

- Después de implementar funcionalidades que hacen queries o llamadas a APIs
- Cuando se detectan problemas de performance
- Antes de hacer deploy a producción
- Durante code review de código crítico

## Instructions

### Optimization Checklist

1. **Database Queries**
   - ✅ Sin N+1 queries
   - ✅ Queries optimizadas con índices apropiados
   - ✅ Uso de `include` o `select` para evitar over-fetching
   - ✅ Paginación cuando sea apropiado
   - ❌ N+1 queries (ej: loop con queries individuales)
   - ❌ Queries sin índices en campos filtrados
   - ❌ Fetching de datos innecesarios

2. **API Calls**
   - ✅ Timeout en todas las llamadas externas
   - ✅ Retry logic apropiado (no infinito)
   - ✅ Caching cuando sea apropiado
   - ✅ Llamadas en paralelo cuando sea posible
   - ❌ Llamadas sin timeout
   - ❌ Retry loops infinitos
   - ❌ Llamadas secuenciales cuando podrían ser paralelas

3. **Code Performance**
   - ✅ Operaciones costosas fuera de loops cuando sea posible
   - ✅ Uso de `useMemo` y `useCallback` cuando sea apropiado
   - ✅ Lazy loading de componentes pesados
   - ✅ Evitar re-renders innecesarios
   - ❌ Operaciones costosas en loops
   - ❌ Re-renders innecesarios
   - ❌ Optimizaciones prematuras

4. **Memory Management**
   - ✅ Cleanup en useEffect cuando sea necesario
   - ✅ Event listeners removidos correctamente
   - ✅ Subscriptions canceladas
   - ❌ Memory leaks (event listeners no removidos)
   - ❌ Subscriptions no canceladas

5. **Caching Strategy**
   - ✅ Caching apropiado para datos que no cambian frecuentemente
   - ✅ Cache invalidation cuando sea necesario
   - ✅ TTL apropiado para cache
   - ❌ Caching innecesario
   - ❌ Cache sin invalidation

### Review Process

1. **Identify Bottlenecks**
   - Revisar queries de base de datos
   - Identificar llamadas a APIs externas
   - Buscar operaciones costosas en código

2. **Analyze Performance**
   - Verificar N+1 queries
   - Verificar timeouts en llamadas externas
   - Verificar uso de índices en queries
   - Verificar operaciones en loops

3. **Suggest Optimizations**
   - Proporcionar ejemplos de código optimizado
   - Sugerir uso de caching cuando sea apropiado
   - Sugerir paralelización cuando sea posible
   - Sugerir índices cuando sea necesario

4. **Verify Improvements**
   - Verificar que optimizaciones no rompan funcionalidad
   - Verificar que optimizaciones mejoren performance
   - Verificar que optimizaciones sean apropiadas

### Best Practices

- **Measure First**: Identificar problemas reales antes de optimizar
- **Avoid Premature Optimization**: No optimizar sin necesidad
- **Focus on Bottlenecks**: Priorizar optimizaciones que tengan mayor impacto
- **Maintain Readability**: No sacrificar legibilidad por optimización

### Dependencies

- **Database Schema**: Entender estructura de base de datos
- **API Documentation**: Entender APIs externas
- **Performance Metrics**: Tener métricas de performance cuando sea posible

### Tools

- Database query analyzer
- Performance profiling tools
- Code analysis tools
- Caching strategies documentation

### Error Handling

- Identificar problemas de performance claramente
- Proporcionar ejemplos de código optimizado
- Sugerir optimizaciones específicas y medibles
- Verificar que optimizaciones no introduzcan bugs
