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
   - ✅ `responses` - Para respuestas en tiempo real

**Cómo habilitar:**
- Busca la tabla en la lista
- Haz clic en el toggle para habilitar Realtime
- Guarda los cambios

### 3. Verificar Permisos RLS (Row Level Security)

Asegúrate de que las políticas RLS permitan lectura para las tablas:
- `players` - Debe permitir SELECT para usuarios autenticados o anónimos
- `game_sessions` - Debe permitir SELECT para usuarios autenticados o anónimos
- `responses` - Debe permitir SELECT si usas Realtime para respuestas

**Si usás publicación por SQL:**
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE game_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE players;
ALTER PUBLICATION supabase_realtime ADD TABLE responses;
```

## ✅ Checklist rápido (validación Realtime)

Validá estos puntos si los cambios no se ven sin refrescar (host o invitados):

| Check | Cómo verificar | En nuestro código |
|-------|-----------------|-------------------|
| **Tabla en Realtime** | Dashboard → Database → Replication: `game_sessions`, `players`, `responses` en la lista | — |
| **Canal llega a SUBSCRIBED** | Consola: buscar `subscription_status` / `subscription_success` o `SUBSCRIBED` | `game-lobby.tsx`, `facilitator-view.tsx`, `gameplay-view.tsx`: `.subscribe((status) => { ... })` con log de status |
| **RLS permite SELECT** | Dashboard → Authentication → Policies: políticas que permitan SELECT en esas tablas | Si RLS está activo, añadí política tipo `USING (true)` para SELECT en desarrollo o según tu regla |
| **Cliente correcto** | Realtime solo funciona con cliente browser (WebSocket) | `lib/supabase/client.ts` usa `createBrowserClient`; componentes de juego importan `createClient` desde `@/lib/supabase/client` ✅ |
| **Cleanup en useEffect** | Evita canales duplicados y fugas | Todos los efectos Realtime hacen `return () => supabase.removeChannel(channel)` ✅ |
| **Sin re-suscribir por dependencias** | Si `session` o `fetchSession` están en deps del efecto, el canal se destruye y recrea; se pueden perder eventos | Lobby: uso de `sessionRef` y deps `[supabase, sessionId, router]`. Facilitator: uso de `fetchSessionRef` y deps `[supabase, sessionId, router]` ✅ |

## 🔄 Patrón: Realtime + polling de respaldo

Para que todo quede sincronizado aunque Realtime falle (RLS, Replication, red), en todos los flujos compartidos usamos **Realtime como canal principal** y **polling periódico como respaldo**:

| Flujo | Vista | Realtime | Polling respaldo |
|-------|--------|----------|------------------|
| **Jugadores se unen al lobby** | Lobby (host) | INSERT `players` | Cada 2 s: GET session → `setPlayers` |
| **Host inicia el juego** | Lobby (invitados) | UPDATE `game_sessions` status=playing | Cada 2 s: GET session → si status=playing, redirigir a /game/play |
| **Cambio de pregunta / puntajes / partida terminada** | Gameplay (todos) | UPDATE `game_sessions`, UPDATE `players` | Cada 3 s: GET session → actualizar pregunta, score, session, redirigir si finished |
| **Vista del facilitador** | Facilitator (host) | UPDATE `game_sessions`, `players`, INSERT `responses` | Cada 3 s: `fetchSession()` |

Así, si en algún momento no llega el evento de Realtime, en unos segundos el polling corrige el estado y todo sigue sincronizado sin refrescar la página.

## ⚡ Rendimiento y buenas prácticas del polling

### ¿Es buena práctica usar tanto polling?

**Sí, con matices.** Usar polling como **respaldo** de Realtime es una práctica aceptable y común:

| Aspecto | Comentario |
|--------|-------------|
| **Carga en servidor** | Baja si hay pocas sesiones: cada cliente hace 1 request cada 2–3 s. Con muchos jugadores (p. ej. 20 en una sesión) son ~20 requests cada 3 s; el endpoint GET session es ligero (una query por sesión). |
| **Batería / red** | Los intervalos de 2–3 s son razonables para un juego en vivo. Se optimiza **no haciendo polling cuando la pestaña está oculta** (Page Visibility API). |
| **Realtime primero** | Cuando Realtime funciona, la UI se actualiza al instante; el polling solo corrige si algo no llegó. No sustituye Realtime, lo complementa. |
| **Alternativas** | Sin polling, si Realtime falla el usuario tendría que refrescar. Otra opción sería solo Realtime y mostrar un botón “Sincronizar” si se detecta desincronización; el polling evita ese paso. |

### Optimizaciones aplicadas

1. **Pausa con pestaña oculta**: Si la pestaña está en segundo plano (`document.visibilityState === 'hidden'`), no se ejecuta el request del polling. Al volver a la pestaña, el siguiente tick del intervalo vuelve a sincronizar. Así se reduce uso de red y batería cuando el usuario no mira la app.
2. **Un solo intervalo por vista**: Cada vista (lobby, gameplay, facilitator) tiene un único efecto de polling que actualiza todo lo necesario, sin duplicar intervalos para la misma información.
3. **Intervalos moderados**: 2 s en lobby (donde se espera “Start” o “Join”) y 3 s en gameplay/facilitator equilibran buena sincronía y carga aceptable.

### Cuándo revisar de nuevo

- Si en producción hay **muchas sesiones concurrentes** (decenas o cientos), conviene monitorear carga del GET session y valorar subir el intervalo (p. ej. 5 s) o un endpoint más liviano (solo `status` + `current_question`).
- Si Realtime está **siempre estable** (Replication + RLS bien configurados), el polling solo actuará en casos raros; el coste extra es bajo.

## 🔍 Debug rápido (consola)

Para ver si llegan eventos de Supabase en cualquier vista:

```typescript
// En el navegador (consola) o temporalmente en un componente:
const channel = supabase
  .channel('debug-game-sessions')
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'game_sessions',
  }, (payload) => console.log('✅ Cambio game_sessions:', payload))
  .subscribe((status, err) => {
    console.log('📡 Status:', status)  // Debe ser "SUBSCRIBED"
    if (err) console.error('❌ Error:', err)
  })
// No olvidar: supabase.removeChannel(channel) al desmontar
```

Si `status` no es `SUBSCRIBED` o no ves logs al hacer una acción (ej. Start), revisá Replication y RLS.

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

### Escenario de Prueba: Lobby y Start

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

3. **Resultado Esperado (Lobby)**:
   - ✅ El host ve al jugador aparecer automáticamente (sin recargar). Si Realtime para la tabla `players` no está habilitado o RLS bloquea, un **polling cada 2 segundos** actualiza la lista de jugadores en la vista del host.
   - ✅ El jugador ve su nombre en la lista
   - ✅ Ambos ven el mismo número de jugadores (en cuanto Realtime notifique o pase el siguiente ciclo de polling)

4. **Start Challenge**:
   - El host hace clic en "Start Challenge".
   - **Resultado esperado**: El host es redirigido a la pantalla de juego y **los invitados son redirigidos automáticamente** a la misma pantalla sin tener que refrescar. Si Realtime no entrega el evento (por RLS o publicación), un **polling cada 2 segundos** redirige a los invitados en cuanto el estado de la sesión pasa a `playing`.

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
