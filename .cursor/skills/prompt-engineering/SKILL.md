---
name: prompt-engineering
description: Diseñar prompts efectivos para LLMs, optimizar para calidad y eficiencia de tokens. Usar cuando se necesite mejorar o crear prompts para generación de challenges.
---

# Prompt Engineering

Diseña y optimiza prompts para Large Language Models para generar challenges de alta calidad de forma eficiente.

## When to Use

- Al crear nuevos prompts para generación de challenges
- Cuando se necesita optimizar prompts existentes
- Para reducir costos de tokens sin perder calidad
- Al implementar few-shot learning o chain-of-thought

## Instructions

### Prompt Structure

1. **System Instructions**
   - Definir rol del LLM
   - Establecer contexto y objetivos
   - Especificar formato de salida

2. **Context Injection**
   - Incluir datos de research (CVEs, técnicas)
   - Parámetros del usuario (tema, nivel, formato)
   - Ejemplos de challenges bien formados (few-shot)

3. **Output Format**
   - Especificar estructura JSON esperada
   - Definir campos requeridos
   - Incluir ejemplos de formato

4. **Constraints**
   - Límites de longitud
   - Restricciones de contenido
   - Validaciones requeridas

### Best Practices

- **Token Efficiency**: Reducir tokens sin perder información esencial
- **Few-Shot Learning**: Incluir 2-3 ejemplos de alta calidad
- **Structured Output**: Solicitar JSON estructurado para parsing fácil
- **Context Prioritization**: Priorizar información más relevante
- **Validation Instructions**: Pedir al LLM que valide su propia salida

### Optimization Techniques

- Usar abreviaciones cuando sea claro
- Eliminar redundancias
- Priorizar información crítica
- Usar referencias en lugar de repetir contenido

### Dependencies

- **None**: Skill independiente
- **Used by**: `@challenge-generation`

### Tools

- LLM API (OpenAI, Anthropic)
- Prompt templates
- Token counting utilities

### Error Handling

- Validar prompts antes de enviar
- Manejar respuestas malformadas
- Implementar retry con prompts mejorados
- Log prompts para debugging y mejora continua
