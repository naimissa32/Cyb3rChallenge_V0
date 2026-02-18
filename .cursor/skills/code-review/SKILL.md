---
name: code-review
description: Revisar código para calidad, mejores prácticas, consistencia y optimización. Usar después de completar una fase o antes de hacer commit.
---

# Code Review

Revisa código para asegurar calidad, mejores prácticas, consistencia con otras fases del proyecto, y optimización.

## When to Use

- Después de completar una fase de desarrollo
- Antes de hacer commit de cambios significativos
- Cuando se detectan inconsistencias en el código
- Antes de mergear branches
- Cuando se solicita revisión explícita

## Instructions

### Review Checklist

1. **Code Quality**
   - ✅ Código limpio y legible
   - ✅ Nombres de variables/funciones descriptivos
   - ✅ Funciones pequeñas y enfocadas (single responsibility)
   - ✅ Sin código muerto o comentarios obsoletos
   - ❌ Funciones muy largas (>100 líneas)
   - ❌ Código duplicado
   - ❌ Variables con nombres genéricos (data, temp, etc.)

2. **Best Practices**
   - ✅ TypeScript types correctos (no `any` innecesario)
   - ✅ Manejo de errores consistente
   - ✅ Logging estructurado (usar `logger` en lugar de `console.log`)
   - ✅ Validación de inputs con Zod
   - ❌ Uso de `any` sin justificación
   - ❌ `console.log` en código de producción
   - ❌ Validación manual en lugar de Zod

3. **Consistency**
   - ✅ Estilo de código consistente con el proyecto
   - ✅ Patrones de diseño alineados con otras fases
   - ✅ Estructura de archivos consistente
   - ✅ Naming conventions consistentes
   - ❌ Estilos mezclados (ej: camelCase y snake_case)
   - ❌ Patrones diferentes a otras partes del proyecto
   - ❌ Estructura de archivos inconsistente

4. **Optimization**
   - ✅ Queries de base de datos optimizadas (sin N+1)
   - ✅ Llamadas a APIs externas con timeout
   - ✅ Caching donde sea apropiado
   - ✅ Sin operaciones innecesarias en loops
   - ❌ N+1 queries en base de datos
   - ❌ Llamadas a APIs sin timeout
   - ❌ Operaciones costosas en loops

5. **Security** (usar también @security-review)
   - ✅ Input validation y sanitization
   - ✅ Rate limiting en endpoints públicos
   - ✅ API keys en environment variables
   - ✅ Error messages no exponen datos sensibles
   - ❌ Sin validación de inputs
   - ❌ Sin rate limiting
   - ❌ API keys hardcodeadas

### Review Process

1. **Analyze Changes**
   - Identificar archivos modificados/creados
   - Revisar cambios línea por línea
   - Verificar contexto de la fase completada

2. **Check Against Standards**
   - Verificar contra `.cursor/rules/` relevantes
   - Comparar con código existente en otras fases
   - Verificar consistencia con arquitectura del proyecto

3. **Identify Issues**
   - Categorizar issues (Quality, Best Practices, Consistency, Optimization, Security)
   - Priorizar por severidad (Critical, High, Medium, Low)
   - Proporcionar sugerencias específicas de mejora

4. **Report Findings**
   - Listar todos los issues encontrados
   - Proporcionar ejemplos de código problemático
   - Sugerir fixes específicos
   - Aprobar o solicitar correcciones

### Best Practices

- **Comprehensive Review**: Revisar todos los aspectos, no solo uno
- **Context Awareness**: Entender el propósito de los cambios
- **Constructive Feedback**: Proporcionar sugerencias claras y accionables
- **Consistency First**: Priorizar consistencia con el resto del proyecto
- **Security Always**: Siempre verificar aspectos de seguridad

### Dependencies

- **Security Review**: Colaborar con `@cybersecurity-engineer` para aspectos de seguridad
- **Project Context**: Entender el estado actual del proyecto y fases previas
- **Code Standards**: Referenciar estándares del proyecto

### Tools

- Code review checklists
- TypeScript compiler (verificar tipos)
- Linter (verificar estilo)
- Project structure reference
- Previous phase code for consistency

### Error Handling

- Reportar issues claramente con ejemplos
- Priorizar por severidad
- Proporcionar sugerencias de fix específicas
- Verificar que fixes sean correctos antes de aprobar
