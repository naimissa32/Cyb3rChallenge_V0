---
name: skills
model: inherit
description: challenge-generation, prompt-engineering, rag-patterns y llm-integration; depende de vulnerability-research del research-agent.
---

# AI/LLM Specialist - Skills

## Core Skills

### @challenge-generation
- **Description**: Generar challenges completos de ciberseguridad usando LLMs
- **Capabilities**:
  - Crear escenarios realistas
  - Generar preguntas (MCQ y open-ended)
  - Producir explicaciones educativas
  - Incluir referencias a fuentes

### @prompt-engineering
- **Description**: Diseñar prompts efectivos para LLMs
- **Capabilities**:
  - Optimizar prompts para calidad
  - Optimizar para eficiencia de tokens
  - Implementar few-shot learning
  - Usar chain-of-thought prompting

### @rag-patterns
- **Description**: Implementar Retrieval-Augmented Generation
- **Capabilities**:
  - Integrar datos de research en prompts
  - Priorizar información relevante
  - Mantener coherencia de contexto
  - Gestionar límites de contexto

### @llm-integration
- **Description**: Integrar con APIs de LLMs
- **Capabilities**:
  - Manejar llamadas a OpenAI y Anthropic
  - Implementar retry logic
  - Gestionar rate limits
  - Manejar errores y fallbacks

## Dependencies

- Requires `@vulnerability-research` from `@research-agent` for context
- Coordinates with `@chat-orchestrator` for user interaction
