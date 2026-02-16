---
name: caching-strategy
description: Implementar caching para optimizar consultas de research, fuzzy matching. Usar cuando se necesite reducir latencia y costos de APIs externas.
---

# Caching Strategy

Implementa caching inteligente para resultados de research con fuzzy matching para cache hits.

## When to Use

- Para cachear resultados de research queries
- Cuando se necesita reducir latencia
- Para optimizar costos de APIs externas
- Al implementar fuzzy matching para queries similares

## Instructions

### Caching Process

1. **Cache Key Generation**
   - Generar key basado en query (topic + services + keywords)
   - Normalizar key (lowercase, trim, etc.)

2. **Fuzzy Matching**
   - Comparar query actual con queries cacheadas
   - Usar algoritmo de similitud (Levenshtein, etc.)
   - Threshold de similitud (ej: 80%+)

3. **Cache Hit**
   - Si match encontrado, retornar resultado cacheado
   - Verificar que cache no esté expirado
   - Actualizar timestamp de acceso

4. **Cache Miss**
   - Ejecutar query real
   - Guardar resultado en cache
   - Retornar resultado

5. **Cache Expiration**
   - Expirar cache después de 24 horas
   - Invalidar cache si datos críticos cambian
   - Limpiar cache antiguo periódicamente

### Best Practices

- **Fuzzy Matching**: Permitir queries similares usar cache
- **Expiration**: Balancear freshness vs performance
- **Storage**: Usar storage eficiente (memory, Redis, database)
- **Invalidation**: Invalidar cuando datos críticos cambian
- **Monitoring**: Monitorear hit rate y performance

### Dependencies

- **None**: Skill independiente
- **Used by**: `@vulnerability-research`

### Tools

- Cache storage (memory, Redis, Supabase)
- Fuzzy matching algorithms
- Cache management utilities

### Error Handling

- Manejar errores de cache gracefully
- Fallback a query real si cache falla
- Validar datos cacheados antes de usar
- Log cache hits/misses para optimización
