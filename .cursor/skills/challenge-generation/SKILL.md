---
name: challenge-generation
description: Generar challenges de ciberseguridad completos usando IA (LLM). Usar cuando se necesite crear un challenge personalizado basado en vulnerabilidades actuales.
---

# Challenge Generation

Genera challenges completos de ciberseguridad usando Large Language Models (LLM) con contexto de investigación de vulnerabilidades.

## When to Use

- Cuando el usuario solicita crear un challenge de ciberseguridad
- Durante el flujo de creación conversacional de challenges
- Cuando se necesita generar contenido educativo sobre vulnerabilidades
- Para crear escenarios realistas basados en amenazas actuales

## Instructions

### Prerequisites

- Requiere datos de investigación de vulnerabilidades (`@vulnerability-research`)
- Necesita parámetros del usuario (tema, enfoque, audiencia, formato)
- Acceso a APIs de LLM (OpenAI GPT-4o o Anthropic Claude Sonnet 4.5)

### Process

1. **Receive Context**
   - Obtener `ValidatedInformation` del research agent
   - Recibir parámetros del usuario (tema, nivel, cantidad de preguntas)
   - Validar que toda la información necesaria esté disponible

2. **Build Prompt**
   - Construir prompt estructurado con:
     - Escenario narrativo basado en vulnerabilidades reales
     - Parámetros del usuario (nivel, enfoque, formato)
     - Datos de research (CVEs, técnicas, fuentes)
   - Incluir formato de salida esperado (JSON estructurado)

3. **Generate Challenge**
   - Llamar a LLM (OpenAI o Anthropic con fallback)
   - Usar timeout de 60 segundos
   - Manejar errores y rate limits apropiadamente

4. **Parse and Validate**
   - Parsear respuesta del LLM a estructura `Challenge`
   - Validar que tenga:
     - Título y escenario
     - Número correcto de preguntas
     - Opciones para MCQ
     - Explicaciones educativas
     - Referencias a fuentes

5. **Save to Database**
   - Guardar challenge en base de datos
   - Asociar con usuario creador
   - Retornar challenge completo

### Best Practices

- **Use RAG Pattern**: Siempre incluir datos de research en el prompt
- **Error Handling**: Implementar fallback entre OpenAI y Anthropic
- **Token Optimization**: Optimizar prompts para reducir costos
- **Quality**: Validar que las preguntas sean técnicamente correctas
- **References**: Incluir referencias a fuentes oficiales (CVEs, advisories)

### Dependencies

- **Required**: `@vulnerability-research` - Necesita datos de investigación
- **Coordinates with**: `@chat-orchestrator` - Para flujo conversacional
- **Uses**: `@database-schema` - Para guardar challenges

### Tools

- OpenAI API (GPT-4o)
- Anthropic API (Claude Sonnet 4.5)
- Vercel AI SDK
- Prisma (database)

### Error Handling

- Si LLM falla, intentar con provider alternativo
- Si timeout, retornar error claro al usuario
- Si quota exceeded, proporcionar mensaje específico con links a billing
- Validar respuesta antes de guardar en database
