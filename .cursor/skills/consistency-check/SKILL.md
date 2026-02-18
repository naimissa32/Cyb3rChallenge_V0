---
name: consistency-check
description: Verificar que los cambios son consistentes con otras fases del proyecto, patrones establecidos, y arquitectura general.
---

# Consistency Check

Verifica que los cambios implementados son consistentes con otras fases del proyecto, patrones establecidos, y la arquitectura general.

## When to Use

- Después de completar una fase de desarrollo
- Cuando se detectan inconsistencias en el código
- Antes de hacer commit de cambios significativos
- Durante code review

## Instructions

### Consistency Checklist

1. **Code Style**
   - ✅ Estilo de código consistente con el resto del proyecto
   - ✅ Indentación consistente (tabs o spaces, pero no mezclado)
   - ✅ Formato de imports consistente
   - ✅ Comentarios en el mismo estilo
   - ❌ Estilos mezclados
   - ❌ Formato inconsistente

2. **Naming Conventions**
   - ✅ Convenciones de nombres consistentes
   - ✅ camelCase para funciones/variables
   - ✅ PascalCase para componentes/clases
   - ✅ UPPER_CASE para constantes
   - ❌ Convenciones mezcladas
   - ❌ Nombres inconsistentes

3. **File Structure**
   - ✅ Estructura de archivos consistente con otras fases
   - ✅ Organización por feature/domain
   - ✅ Ubicación de tipos, utils, components consistente
   - ❌ Estructura diferente a otras fases
   - ❌ Archivos en ubicaciones inconsistentes

4. **Patterns & Architecture**
   - ✅ Patrones de diseño consistentes con otras fases
   - ✅ Arquitectura alineada con el proyecto
   - ✅ Abstracciones similares a otras partes
   - ❌ Patrones diferentes sin justificación
   - ❌ Arquitectura inconsistente

5. **API Design**
   - ✅ Estructura de API endpoints consistente
   - ✅ Formato de requests/responses consistente
   - ✅ Manejo de errores consistente
   - ❌ Estructuras de API diferentes
   - ❌ Formatos de respuesta inconsistentes

6. **Error Handling**
   - ✅ Patrón de manejo de errores consistente
   - ✅ Estructura de errores consistente
   - ✅ Logging consistente
   - ❌ Patrones de error diferentes
   - ❌ Logging inconsistente

7. **Type Definitions**
   - ✅ Tipos definidos en `types/` cuando es apropiado
   - ✅ Reutilización de tipos existentes
   - ✅ Estructura de tipos consistente
   - ❌ Tipos duplicados
   - ❌ Tipos definidos en lugares inconsistentes

8. **Component Patterns**
   - ✅ Patrones de componentes consistentes
   - ✅ Estructura de props consistente
   - ✅ Manejo de estado consistente
   - ❌ Patrones de componentes diferentes
   - ❌ Estructura de props inconsistente

### Review Process

1. **Compare with Previous Phases**
   - Revisar código de fases anteriores
   - Identificar patrones establecidos
   - Comparar implementaciones similares

2. **Check Architecture Alignment**
   - Verificar que sigue la arquitectura del proyecto
   - Comparar con decisiones arquitectónicas previas
   - Verificar consistencia con BACKEND_DEVELOPMENT_GUIDE.md

3. **Identify Inconsistencies**
   - Listar todas las inconsistencias encontradas
   - Categorizar por tipo (style, patterns, architecture)
   - Priorizar por impacto

4. **Suggest Alignments**
   - Proporcionar ejemplos de cómo debería ser
   - Sugerir refactorizaciones para alinear
   - Verificar que cambios no rompan consistencia existente

### Best Practices

- **Reference Previous Phases**: Siempre comparar con código de fases anteriores
- **Follow Established Patterns**: Usar patrones ya establecidos en el proyecto
- **Maintain Architecture**: No introducir cambios arquitectónicos sin justificación
- **Consistency Over Perfection**: Priorizar consistencia sobre perfección individual

### Dependencies

- **Previous Phase Code**: Revisar código de fases anteriores
- **Architecture Documentation**: Referenciar BACKEND_DEVELOPMENT_GUIDE.md
- **Project Standards**: Verificar estándares del proyecto

### Tools

- Code comparison tools
- Project structure reference
- Previous phase code examples
- Architecture documentation

### Error Handling

- Identificar inconsistencias claramente
- Proporcionar ejemplos de código consistente
- Sugerir alineaciones específicas
- Verificar que fixes mantengan consistencia
