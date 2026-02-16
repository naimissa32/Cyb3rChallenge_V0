---
name: frontend-architecture
description: Coordinar desarrollo frontend, mantener consistencia de diseño. Usar cuando se necesite coordinar trabajo frontend o mantener arquitectura consistente.
---

# Frontend Architecture

Coordina desarrollo frontend y mantiene consistencia arquitectónica en Next.js y React.

## When to Use

- Al coordinar trabajo de múltiples desarrolladores frontend
- Cuando se necesita mantener consistencia de diseño
- Para revisar cambios frontend por arquitectura
- Al implementar nuevos patrones o componentes

## Instructions

### Architecture Coordination

1. **Review Changes**
   - Revisar todos los cambios frontend
   - Verificar que sigan patrones del proyecto
   - Asegurar consistencia con design system

2. **Enforce Patterns**
   - Next.js App Router patterns
   - Server Components vs Client Components
   - Component composition patterns
   - State management strategies

3. **Maintain Consistency**
   - Design system (Jony Ive minimalism)
   - Code organization
   - Naming conventions
   - File structure

4. **Coordinate Sub-Agents**
   - Delegar a `@ui-designer` para diseño
   - Delegar a `@view-builder` para componentes
   - Delegar a `@gamification-specialist` para game elements

### Best Practices

- **App Router**: Usar Next.js App Router patterns
- **Component Composition**: Preferir composición sobre herencia
- **Type Safety**: TypeScript strict mode
- **Performance**: Code splitting, lazy loading
- **Accessibility**: WCAG 2.1 AA compliance

### Dependencies

- **None**: Skill de coordinación
- **Coordinates**: `@ui-design`, `@component-patterns`, `@gamification`

### Tools

- Next.js 16+
- React
- TypeScript
- Design system documentation

### Error Handling

- Validar que cambios no rompan arquitectura
- Proporcionar feedback constructivo
- Sugerir mejoras cuando sea necesario
- Aprobar cambios cuando cumplan estándares
