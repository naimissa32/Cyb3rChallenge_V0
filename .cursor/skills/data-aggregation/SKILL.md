---
name: data-aggregation
description: Combinar y validar información de múltiples fuentes de research. Usar cuando se necesite agregar datos de diferentes APIs de seguridad.
---

# Data Aggregation

Combina y valida información de múltiples fuentes de investigación de vulnerabilidades.

## When to Use

- Después de consultar múltiples APIs de seguridad
- Para deduplicar resultados de diferentes fuentes
- Al priorizar información por relevancia
- Para formatear datos para uso en prompts

## Instructions

### Aggregation Process

1. **Collect Results**
   - Recibir resultados de todas las fuentes (NVD, CISA, GitHub, MITRE, RSS)
   - Cada fuente retorna datos en su formato específico

2. **Deduplicate**
   - Identificar CVEs duplicados
   - Consolidar información de múltiples fuentes
   - Mantener referencias a todas las fuentes

3. **Validate Credibility**
   - Priorizar fuentes oficiales (NVD, CISA)
   - Validar que información sea reciente
   - Filtrar información obsoleta o irrelevante

4. **Score Relevance**
   - Calcular score de relevancia basado en:
     - CVSS score (si disponible)
     - Fecha (más reciente = más relevante)
     - Fuente oficial (NVD, CISA = más confiable)
   - Priorizar información más relevante

5. **Format for Use**
   - Formatear como `ValidatedInformation`
   - Incluir referencias a fuentes
   - Estructurar para fácil uso en prompts

### Best Practices

- **Source Priority**: NVD > CISA > GitHub > MITRE > RSS
- **Deduplication**: Consolidar sin perder información
- **Relevance Scoring**: Priorizar información más útil
- **Format Consistency**: Formato consistente para fácil uso

### Dependencies

- **Requires**: Resultados de `@vulnerability-research`
- **Used by**: `@challenge-generation`

### Tools

- Research agent results
- Validation utilities
- Scoring algorithms

### Error Handling

- Manejar casos donde algunas fuentes no retornan datos
- Validar que datos agregados sean coherentes
- Retornar resultados parciales si es necesario
- Log proceso de agregación para debugging
