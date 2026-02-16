---
name: security-review
description: Revisar código, procesos y arquitectura para vulnerabilidades de seguridad. Usar antes de deploy o cuando se modifique código crítico.
---

# Security Review

Revisa código, endpoints y procesos para identificar vulnerabilidades de seguridad y asegurar compliance con mejores prácticas.

## When to Use

- Antes de hacer deploy a producción
- Cuando se crean o modifican endpoints API
- Al implementar autenticación/autorización
- Cuando se maneja input del usuario
- Antes de marcar tareas de seguridad como completas

## Instructions

### Security Checklist

1. **Input Validation**
   - ✅ Todos los inputs validados con Zod
   - ✅ Longitud máxima verificada
   - ✅ Sanitización aplicada (XSS, injection)
   - ❌ No raw SQL con user input
   - ❌ No direct user input en LLM prompts sin sanitización

2. **Authentication & API Keys**
   - ✅ API keys en environment variables solamente
   - ✅ API keys nunca en logs o errores
   - ✅ No credenciales hardcodeadas
   - ❌ API keys en código o git
   - ❌ API keys en mensajes de error

3. **Rate Limiting**
   - ✅ Rate limiting en todos los endpoints públicos
   - ✅ Límites apropiados (5 challenges/hour)
   - ✅ Timeout en llamadas externas (30s research, 60s LLM)
   - ❌ Sin rate limiting
   - ❌ Sin timeouts

4. **Error Handling**
   - ✅ Mensajes de error genéricos (no detalles internos)
   - ✅ No stack traces en producción
   - ✅ No datos sensibles en errores
   - ❌ Mensajes detallados exponiendo internos
   - ❌ API keys en respuestas de error

5. **LLM Prompt Security**
   - ✅ User input sanitizado antes de LLM
   - ✅ Estructura de prompt previene injection
   - ✅ Límites de longitud de input
   - ❌ Direct user input en prompts
   - ❌ Sin validación de prompts

### Review Process

1. **Code Review**
   - Revisar archivos modificados
   - Verificar checklist de seguridad
   - Identificar vulnerabilidades potenciales

2. **Report Issues**
   - Críticas: Deben corregirse antes de deploy
   - Altas: Deben corregirse pronto
   - Medias: Nice to have

3. **Approve or Request Fixes**
   - Aprobar si no hay issues críticas
   - Solicitar correcciones si hay problemas
   - Verificar que fixes sean correctos

### Best Practices

- **Comprehensive Review**: Revisar todos los aspectos de seguridad
- **OWASP Top 10**: Verificar contra OWASP Top 10
- **Input Validation**: Siempre validar y sanitizar
- **Error Messages**: No exponer información sensible
- **Logging**: No loggear datos sensibles

### Dependencies

- **None**: Es un agente de revisión independiente
- **Reviews**: Código de todos los agentes

### Tools

- Security checklists (`.cursor/rules/cybersecurity-engineer.md`)
- OWASP Top 10 reference
- Code review process
- Security standards documentation

### Error Handling

- Reportar issues claramente
- Priorizar por severidad
- Proporcionar sugerencias de fix
- Verificar que fixes sean correctos
