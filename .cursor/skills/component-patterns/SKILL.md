---
name: component-patterns
description: Crear componentes React reutilizables siguiendo patrones del proyecto. Usar cuando se necesite crear nuevos componentes o páginas.
---

# Component Patterns

Crea componentes React reutilizables siguiendo patrones establecidos del proyecto.

## When to Use

- Al crear nuevos componentes
- Para construir páginas completas
- Cuando se necesita seguir patrones del proyecto
- Al implementar componentes reutilizables

## Instructions

### Component Structure

1. **Component Organization**
   ```typescript
   // components/challenge/challenge-card.tsx
   import { Card, CardHeader, CardTitle } from '@/components/ui/card'
   
   interface ChallengeCardProps {
     challenge: Challenge
     onSelect?: (id: string) => void
   }
   
   export function ChallengeCard({ challenge, onSelect }: ChallengeCardProps) {
     // Component implementation
   }
   ```

2. **Page Structure**
   ```typescript
   // app/challenges/page.tsx
   export default async function ChallengesPage() {
     const challenges = await getChallenges()
     
     return (
       <div className="container mx-auto py-8">
         {/* Page content */}
       </div>
     )
   }
   ```

3. **Patterns to Follow**
   - Server Components por defecto
   - Client Components solo cuando necesario
   - TypeScript strict types
   - shadcn/ui base components
   - Tailwind CSS para styling

### Best Practices

- **Reusability**: Componentes reutilizables y composables
- **Type Safety**: TypeScript types explícitos
- **Consistency**: Seguir patrones existentes
- **Performance**: Optimizar renders y loading
- **Accessibility**: WCAG 2.1 AA compliance

### Dependencies

- **Requires**: `@ui-design` (para diseño)
- **Used by**: `@frontend-architecture`

### Tools

- Next.js App Router
- React
- TypeScript
- shadcn/ui
- Tailwind CSS

### Error Handling

- Error boundaries para errores de render
- Loading states apropiados
- Empty states cuando no hay datos
- Error messages user-friendly
