---
name: llm-integration
description: Integrar con APIs de LLMs (OpenAI, Anthropic), manejar retries, rate limits, fallbacks. Usar cuando se necesite hacer llamadas a LLMs de forma robusta.
---

# LLM Integration

Integra con APIs de Large Language Models manejando errores, rate limits, y fallbacks entre providers.

## When to Use

- Al hacer llamadas a OpenAI o Anthropic
- Cuando se necesita manejar rate limits
- Para implementar fallback entre providers
- Al manejar errores de LLM APIs

## Instructions

### Provider Setup

1. **OpenAI Client**
   - API Key: `OPENAI_API_KEY`
   - Default Model: `gpt-4o`
   - Timeout: 60 segundos

2. **Anthropic Client**
   - API Key: `ANTHROPIC_API_KEY` o `ANTHROPIC_API_KEY_2` (prioridad)
   - Default Model: `claude-sonnet-4-5-20250929`
   - Timeout: 60 segundos

### Error Handling

1. **Rate Limits (429)**
   - Implementar exponential backoff
   - Retry hasta 3 veces
   - Si ambos providers fallan, retornar error claro

2. **Quota Exceeded**
   - Detectar diferencia entre rate limit y quota
   - Retornar error inmediato con link a billing
   - No retry si es quota exceeded

3. **Authentication Errors (401)**
   - Verificar API key
   - Log error con detalles (sin exponer key)
   - Retornar error claro al usuario

4. **Timeout**
   - Timeout de 60 segundos por defecto
   - Retornar error si timeout
   - No retry en timeout

### Fallback Strategy

1. **Primary Provider**: Intentar OpenAI primero
2. **Fallback**: Si OpenAI falla, intentar Anthropic
3. **Error**: Si ambos fallan, retornar error descriptivo

### Best Practices

- **API Key Management**: Limpiar keys (remover whitespace, quotes)
- **Logging**: Log errores con contexto (sin exponer keys)
- **Timeout**: Siempre usar timeout para evitar hangs
- **Retry Logic**: Exponential backoff para rate limits
- **Error Messages**: Mensajes user-friendly con acciones claras

### Dependencies

- **None**: Skill independiente
- **Used by**: `@challenge-generation`, `@prompt-engineering`

### Tools

- OpenAI API client (`lib/llm/openai-client.ts`)
- Anthropic API client (`lib/llm/anthropic-client.ts`)
- Vercel AI SDK
- Timeout utilities (`lib/utils/timeout.ts`)

### Error Handling

- Distinguir entre rate limit y quota exceeded
- Implementar fallback entre providers
- Proporcionar mensajes de error claros y accionables
- Log errores para debugging sin exponer información sensible
