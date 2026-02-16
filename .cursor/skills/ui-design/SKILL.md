---
name: ui-design
description: Diseñar interfaces siguiendo principios de diseño (Jony Ive minimalism). Usar cuando se necesite crear o modificar componentes UI.
---

# UI Design

Diseña interfaces siguiendo principios de diseño minimalista estilo Jony Ive.

## When to Use

- Al crear nuevos componentes UI
- Para modificar componentes existentes
- Cuando se necesita mantener consistencia visual
- Al implementar design system

## Instructions

### Design Principles

1. **Minimalism**
   - "Less is more" philosophy
   - Generous whitespace (1-4rem padding/margins)
   - Clean typography (Geist + JetBrains Mono)
   - Minimal color palette (dark background, green accents)

2. **Component Design**
   - Extender shadcn/ui components
   - Mantener consistencia de spacing
   - Usar border-radius consistente
   - Seguir patrones existentes

3. **Visual Feedback**
   - Subtle hover states
   - Gentle focus glows
   - Smooth transitions (200-400ms)
   - Professional animations

### Best Practices

- **Whitespace**: Usar generosamente para respiración visual
- **Typography**: Mantener jerarquía clara
- **Colors**: Minimal palette, green accents para acciones
- **Animations**: Sutiles y profesionales
- **Accessibility**: WCAG 2.1 AA compliance

### Dependencies

- **None**: Skill independiente
- **Used by**: `@frontend-architecture`, `@component-patterns`

### Tools

- shadcn/ui
- Tailwind CSS
- Design tokens
- Component library

### Error Handling

- Validar que componentes sigan design system
- Proporcionar feedback sobre inconsistencias
- Sugerir mejoras de diseño cuando sea necesario
