---
name: best-practices
description: Verificar que el código sigue mejores prácticas de desarrollo, TypeScript, Next.js, y patrones del proyecto.
---

# Best Practices

Verifica que el código sigue mejores prácticas de desarrollo, TypeScript, Next.js, React, y patrones establecidos en el proyecto.

## When to Use

- Después de implementar nuevas funcionalidades
- Al refactorizar código existente
- Cuando se detectan violaciones de mejores prácticas
- Durante code review

## Instructions

### TypeScript Best Practices

1. **Type Safety**
   - ✅ Usar tipos específicos en lugar de `any`
   - ✅ Tipos derivados de Zod schemas cuando sea posible
   - ✅ Interfaces bien definidas
   - ❌ `any` sin justificación
   - ❌ `as` casts innecesarios
   - ❌ Tipos demasiado genéricos

2. **Type Definitions**
   - ✅ Tipos centralizados en `types/`
   - ✅ Reutilizar tipos existentes
   - ✅ Tipos exportados correctamente
   - ❌ Tipos duplicados
   - ❌ Tipos inline cuando deberían estar en `types/`

### Next.js Best Practices

1. **API Routes**
   - ✅ Server Actions para mutaciones
   - ✅ API Routes para endpoints REST
   - ✅ Validación en server-side
   - ✅ Error handling apropiado
   - ❌ Lógica de negocio en client components
   - ❌ Validación solo en client-side

2. **Server vs Client Components**
   - ✅ Server Components por defecto
   - ✅ `'use client'` solo cuando es necesario
   - ✅ Data fetching en Server Components
   - ❌ `'use client'` innecesario
   - ❌ Data fetching en client components

3. **Error Handling**
   - ✅ Error boundaries para errores de React
   - ✅ Try-catch en async operations
   - ✅ Error responses estructurados
   - ❌ Errores no manejados
   - ❌ Stack traces expuestos al usuario

### React Best Practices

1. **Hooks**
   - ✅ Hooks en el top level
   - ✅ Dependencies correctas en useEffect
   - ✅ Cleanup en useEffect cuando sea necesario
   - ❌ Hooks condicionales
   - ❌ Dependencies faltantes o incorrectas

2. **State Management**
   - ✅ Estado local cuando es suficiente
   - ✅ Context para estado global
   - ✅ Evitar prop drilling excesivo
   - ❌ Estado global innecesario
   - ❌ Props pasadas a través de muchos niveles

3. **Performance**
   - ✅ `useMemo` y `useCallback` cuando sea apropiado
   - ✅ Lazy loading de componentes pesados
   - ✅ Optimización de re-renders
   - ❌ Optimizaciones prematuras
   - ❌ Re-renders innecesarios

### Code Organization

1. **File Structure**
   - ✅ Archivos organizados por feature/domain
   - ✅ Separación de concerns (UI, lógica, tipos)
   - ✅ Imports organizados (externos, internos, relativos)
   - ❌ Archivos muy grandes (>300 líneas)
   - ❌ Lógica mezclada con UI

2. **Naming Conventions**
   - ✅ Nombres descriptivos y específicos
   - ✅ Convenciones consistentes (camelCase para funciones, PascalCase para componentes)
   - ✅ Nombres que reflejan propósito
   - ❌ Nombres genéricos (data, temp, value)
   - ❌ Abreviaciones no estándar

3. **Function Design**
   - ✅ Funciones pequeñas y enfocadas (single responsibility)
   - ✅ Funciones puras cuando sea posible
   - ✅ Parámetros bien definidos
   - ❌ Funciones muy largas (>50 líneas)
   - ❌ Funciones con múltiples responsabilidades

### Error Handling Best Practices

1. **Structured Logging**
   - ✅ Usar `logger` de `lib/utils/logger.ts`
   - ✅ Logs con contexto (sessionId, userId, etc.)
   - ✅ Niveles apropiados (debug, info, warn, error)
   - ❌ `console.log` en código de producción
   - ❌ Logs sin contexto

2. **Error Messages**
   - ✅ Mensajes claros y accionables
   - ✅ No exponer detalles internos
   - ✅ Mensajes de error estructurados
   - ❌ Stack traces expuestos
   - ❌ Mensajes técnicos para usuarios finales

### Validation Best Practices

1. **Input Validation**
   - ✅ Zod schemas para validación
   - ✅ Validación en server-side
   - ✅ Mensajes de error claros
   - ❌ Validación solo en client-side
   - ❌ Validación manual sin Zod

2. **Type Safety**
   - ✅ Tipos derivados de Zod schemas
   - ✅ Validación antes de usar datos
   - ✅ Type guards cuando sea necesario
   - ❌ Type assertions sin validación
   - ❌ Asumir tipos sin verificar

### Dependencies

- **Project Standards**: Referenciar estándares del proyecto
- **TypeScript Config**: Verificar configuración de TypeScript
- **Next.js Docs**: Referenciar documentación oficial de Next.js
- **React Docs**: Referenciar documentación oficial de React

### Tools

- TypeScript compiler
- ESLint configuration
- Project code standards
- Next.js best practices guide
- React best practices guide

### Error Handling

- Identificar violaciones de mejores prácticas
- Proporcionar ejemplos de código correcto
- Sugerir refactorizaciones cuando sea apropiado
- Verificar que fixes sigan mejores prácticas
