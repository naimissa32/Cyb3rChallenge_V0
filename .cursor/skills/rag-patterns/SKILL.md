---
name: rag-patterns
description: Implementar Retrieval-Augmented Generation, integrar contexto de research en prompts de LLM. Usar cuando se necesite enriquecer prompts con datos actualizados.
---

# RAG Patterns

Implementa Retrieval-Augmented Generation integrando datos de investigación de vulnerabilidades en prompts de LLM.

## When to Use

- Al generar challenges con contexto de vulnerabilidades actuales
- Cuando se necesita información actualizada en prompts
- Para combinar múltiples fuentes de datos
- Al mantener coherencia de contexto en generación

## Instructions

### RAG Process

1. **Retrieve**
   - Obtener datos de research (`@vulnerability-research`)
   - Filtrar por relevancia al tema
   - Priorizar información más reciente y crítica

2. **Augment**
   - Integrar datos en prompt de manera estructurada
   - Formatear CVEs, técnicas, fuentes
   - Incluir referencias para verificación

3. **Generate**
   - Enviar prompt aumentado al LLM
   - Generar challenge con contexto enriquecido
   - Validar que se usó la información de research

### Best Practices

- **Relevance Filtering**: Solo incluir información relevante al tema
- **Source Attribution**: Incluir referencias a fuentes oficiales
- **Context Window Management**: Priorizar información más importante
- **Coherence**: Mantener coherencia narrativa con datos de research
- **Validation**: Verificar que el LLM usó la información correctamente

### Data Format

```typescript
interface ValidatedInformation {
  cves: CVE[]
  techniques: MITRETechnique[]
  sources: Source[]
  relevanceScore: number
}
```

### Dependencies

- **Requires**: `@vulnerability-research` (para obtener datos)
- **Used by**: `@challenge-generation`

### Tools

- Research agent output
- LLM API
- Prompt builder utilities

### Error Handling

- Manejar casos donde research no retorna datos
- Validar que datos de research sean relevantes
- Fallback a generación sin RAG si es necesario
- Log integración para debugging
