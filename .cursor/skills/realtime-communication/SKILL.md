---
name: realtime-communication
description: Implementar comunicación en tiempo real usando Supabase Realtime. Usar cuando se necesite sincronizar estado entre múltiples clientes (ej: game sessions).
---

# Realtime Communication

Implementa comunicación en tiempo real usando Supabase Realtime para sincronizar estado de juego entre jugadores.

## When to Use

- Durante game sessions multijugador
- Para sincronizar estado de juego en tiempo real
- Al manejar eventos de jugadores (join, answer, score)
- Para actualizar leaderboards en vivo

## Instructions

### Supabase Realtime Setup

1. **Subscribe to Channel**
   ```typescript
   const channel = supabase
     .channel(`game:${sessionId}`)
     .on('postgres_changes', {
       event: 'UPDATE',
       schema: 'public',
       table: 'game_sessions',
       filter: `id=eq.${sessionId}`
     }, (payload) => {
       // Handle game state update
     })
     .subscribe()
   ```

2. **Broadcast Events**
   - Player join/leave
   - Question updates
   - Answer submissions
   - Score updates
   - Game state changes

3. **Handle State Sync**
   - Sincronizar estado entre todos los clientes
   - Manejar conflictos de estado
   - Actualizar UI en tiempo real

### Best Practices

- **Efficient Subscriptions**: Suscribirse solo a cambios necesarios
- **State Management**: Mantener estado consistente entre clientes
- **Error Handling**: Manejar desconexiones gracefully
- **Performance**: Optimizar para reducir latencia
- **Security**: Validar permisos antes de broadcast

### Dependencies

- **Requires**: `@database-schema` (para modelos de game session)
- **Coordinates with**: `@frontend-architecture` (para integración cliente)

### Tools

- Supabase Realtime
- WebSocket (fallback si necesario)
- Supabase Client

### Error Handling

- Manejar desconexiones de red
- Reconectar automáticamente
- Validar estado antes de aplicar updates
- Log eventos para debugging
