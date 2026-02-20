# 🔧 Guía: Configuración de Supabase Realtime para Desarrollo Local

## ❓ ¿Funciona Realtime Localmente?

**Sí, Supabase Realtime funciona perfectamente en desarrollo local.** No necesitas deployar el código para probar funcionalidades en tiempo real.

## ✅ Requisitos para que Funcione

### 1. Variables de Entorno Configuradas

Asegúrate de tener estas variables en tu `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
```

### 2. Habilitar Realtime en Supabase Dashboard

**⚠️ IMPORTANTE**: Las tablas deben estar habilitadas para Realtime en el dashboard de Supabase.

1. Ve a tu proyecto en [Supabase Dashboard](https://app.supabase.com)
2. Navega a **Database** → **Replication**
3. Asegúrate de que estas tablas estén habilitadas para Realtime:
   - ✅ `players` - Para ver jugadores unirse/salir
   - ✅ `game_sessions` - Para cambios de estado del juego
   - ✅ `player_answers` (opcional) - Para respuestas en tiempo real

**Cómo habilitar:**
- Busca la tabla en la lista
- Haz clic en el toggle para habilitar Realtime
- Guarda los cambios

### 3. Verificar Permisos RLS (Row Level Security)

Asegúrate de que las políticas RLS permitan lectura para las tablas:
- `players` - Debe permitir SELECT para usuarios autenticados o anónimos
- `game_sessions` - Debe permitir SELECT para usuarios autenticados o anónimos

## 🔍 Debugging de Realtime

### Verificar Conexión

1. **Abre la consola del navegador** (F12)
2. Busca logs que empiecen con `[GameLobby]` o `[GameplayView]`
3. Deberías ver:
   ```
   [GameLobby] Setting up Realtime subscription for session: xxx
   [GameLobby] Realtime subscription status: SUBSCRIBED
   [GameLobby] Successfully subscribed to Realtime channel
   ```

### Problemas Comunes

#### ❌ "CHANNEL_ERROR" en la consola

**Causa**: Realtime no está habilitado para las tablas en Supabase.

**Solución**:
1. Ve a Supabase Dashboard → Database → Replication
2. Habilita Realtime para `players` y `game_sessions`
3. Recarga la página

#### ❌ No ves jugadores unirse en tiempo real

**Causas posibles**:
1. Realtime no habilitado (ver arriba)
2. RLS bloqueando las consultas
3. Diferentes sesiones de Supabase (cookies diferentes)

**Solución**:
1. Verifica que Realtime esté habilitado
2. Revisa las políticas RLS en Supabase Dashboard
3. Asegúrate de que ambos usuarios (host y jugador) estén en la misma sesión de juego

#### ❌ Funciona en un navegador pero no en otro

**Causa**: Cookies o localStorage diferentes entre navegadores.

**Solución**:
- Usa el mismo navegador en modo normal e incógnito
- O usa dos dispositivos diferentes en la misma red
- O usa el mismo navegador con dos perfiles diferentes

## 🧪 Prueba Local

### Escenario de Prueba

1. **Usuario 1 (Host)**:
   - Crea un challenge
   - Guarda el challenge
   - Hace clic en "Play Now"
   - Se abre el lobby en: `http://localhost:3000/game/lobby/[sessionId]`
   - Copia el link del lobby

2. **Usuario 2 (Jugador)**:
   - Abre el link del lobby en otra ventana/incógnito
   - Ingresa un nombre
   - Hace clic en "Join Game"

3. **Resultado Esperado**:
   - ✅ El host ve al jugador aparecer automáticamente (sin recargar)
   - ✅ El jugador ve su nombre en la lista
   - ✅ Ambos ven el mismo número de jugadores

### Verificar en Consola

**Host (Usuario 1)**:
```
[GameLobby] Setting up Realtime subscription for session: xxx
[GameLobby] Realtime subscription status: SUBSCRIBED
[GameLobby] Successfully subscribed to Realtime channel
[GameLobby] Player joined via Realtime: {id: "...", name: "Jugador2", ...}
[GameLobby] Updated players list: [...]
```

**Jugador (Usuario 2)**:
```
[GameLobby] Setting up Realtime subscription for session: xxx
[GameLobby] Realtime subscription status: SUBSCRIBED
```

## 📝 Notas Importantes

1. **Realtime funciona localmente**: No necesitas deployar para probar
2. **Requiere configuración en Supabase**: Las tablas deben estar habilitadas
3. **RLS debe permitir lectura**: Para que los cambios se propaguen
4. **Mismo proyecto Supabase**: Ambos usuarios deben usar el mismo proyecto

## 🔄 Si No Funciona

1. **Verifica logs en consola**: Busca errores o warnings
2. **Revisa Supabase Dashboard**: Asegúrate de que Realtime esté habilitado
3. **Verifica RLS**: Las políticas deben permitir SELECT
4. **Prueba en modo incógnito**: Para evitar problemas de cookies
5. **Revisa la red**: Asegúrate de que no haya firewalls bloqueando WebSockets

---

**Última actualización**: 2025-01-XX
