---
name: api-design
description: Diseñar endpoints RESTful, estructurar requests/responses, manejar errores. Usar cuando se necesite crear o modificar endpoints de API.
---

# API Design

Diseña endpoints RESTful siguiendo convenciones y mejores prácticas de Next.js API Routes.

## When to Use

- Cuando se necesita crear un nuevo endpoint API
- Para modificar endpoints existentes
- Al estructurar requests/responses
- Para implementar manejo de errores estandarizado

## Instructions

### Endpoint Structure

1. **Follow REST Conventions**
   - GET: Leer recursos
   - POST: Crear recursos
   - PUT: Actualizar recursos completos
   - DELETE: Eliminar recursos
   - PATCH: Actualizar recursos parciales

2. **Request Validation**
   ```typescript
   import { z } from 'zod'
   
   const requestSchema = z.object({
     topic: z.string().min(1).max(200),
     focus: z.enum(['technical', 'troubleshooting', 'incident-response']).optional(),
   })
   
   const body = requestSchema.parse(await request.json())
   ```

3. **Error Handling**
   ```typescript
   import { createErrorResponse, ApiErrorCode } from '@/types/api'
   
   return NextResponse.json(
     createErrorResponse(
       ApiErrorCode.VALIDATION_ERROR,
       'Invalid topic format'
     ),
     { status: 400 }
   )
   ```

4. **Rate Limiting**
   ```typescript
   import { rateLimit, DEFAULT_RATE_LIMIT } from '@/lib/middleware/rate-limit'
   
   const rateLimitResult = rateLimit(request, DEFAULT_RATE_LIMIT)
   if (rateLimitResult?.rateLimited) {
     return NextResponse.json(/* rate limit error */, { status: 429 })
   }
   ```

5. **Input Sanitization**
   ```typescript
   import { validateMessage, sanitizeForLLM } from '@/lib/utils/input-sanitizer'
   
   const sanitized = validateMessage(body.message)
   const llmSafe = sanitizeForLLM(sanitized)
   ```

### Best Practices

- **Validation**: Siempre validar input con Zod
- **Error Responses**: Usar formato estandarizado (`createErrorResponse`)
- **Rate Limiting**: Implementar en endpoints públicos
- **Input Sanitization**: Sanitizar para prevenir XSS e injection
- **Logging**: Usar logger estructurado para debugging
- **Documentation**: Documentar endpoints con JSDoc

### Response Format

```typescript
// Success
{
  success: true,
  data: { /* response data */ },
  message?: string
}

// Error
{
  success: false,
  error: {
    code: 'VALIDATION_ERROR',
    message: 'Invalid input',
    details?: string
  }
}
```

### Dependencies

- **None**: Es un skill independiente
- **Used by**: `backend-architect`, `integration-specialist`

### Tools

- Next.js API Routes
- TypeScript
- Zod (validation)
- Rate limiting middleware
- Input sanitizer utilities

### Error Handling

- Validar todos los inputs
- Retornar errores estandarizados
- No exponer información sensible en errores
- Log errores para debugging
- Proporcionar mensajes user-friendly
