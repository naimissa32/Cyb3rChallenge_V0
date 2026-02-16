---
name: gamification
description: Implementar elementos de gamificación (puntos, leaderboards, badges). Usar cuando se necesite agregar elementos de juego a la experiencia.
---

# Gamification

Implementa elementos de gamificación para hacer la experiencia más engaging y competitiva.

## When to Use

- Al implementar sistema de puntos
- Para crear leaderboards
- Cuando se necesitan badges o achievements
- Al agregar elementos competitivos

## Instructions

### Gamification Elements

1. **Scoring System**
   - Puntos por respuesta correcta (100 puntos base)
   - Bonificación por rapidez (opcional)
   - Penalización por respuestas incorrectas (opcional)

2. **Leaderboards**
   - Ranking en tiempo real
   - Top 3-5 jugadores mostrados
   - Actualización después de cada pregunta

3. **Progress Indicators**
   - Barra de progreso de preguntas
   - Indicador de posición en ranking
   - Puntos acumulados visibles

4. **Feedback**
   - Animaciones de éxito/error
   - Mensajes motivacionales
   - Celebración al finalizar

### Best Practices

- **Balance**: Puntos justos y balanceados
- **Visibility**: Rankings y progreso siempre visibles
- **Feedback**: Feedback inmediato y claro
- **Competition**: Competencia amistosa, no tóxica
- **Accessibility**: Elementos accesibles para todos

### Dependencies

- **Requires**: `@realtime-communication` (para leaderboards en tiempo real)
- **Used by**: Game components

### Tools

- React state management
- Real-time updates (Supabase Realtime)
- Animation libraries (Framer Motion)
- UI components

### Error Handling

- Manejar casos donde jugadores se desconectan
- Validar scores antes de actualizar leaderboard
- Manejar empates apropiadamente
- Proporcionar feedback claro en errores
