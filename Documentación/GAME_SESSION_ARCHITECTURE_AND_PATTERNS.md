# Arquitectura de sesiones de juego y patrones de diseño

## Resumen ejecutivo

Este documento analiza cómo funciona el flujo de juego (host, invitados, timer, cierre de sesión), qué problemas hay hoy, qué patrones de diseño aplican y qué cambios se necesitan para que el comportamiento sea el esperado.

---

## Arquitectura Completa (Simple)

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        CLIENTE (Next.js / React)                         │
│                                                                         │
│  ┌───────────────────┐    ┌───────────────────┐    ┌─────────────────┐ │
│  │  Host             │    │  Invitado 1       │    │  Invitado 2     │ │
│  │  FacilitatorView  │    │  GameLobby →      │    │  GameplayView   │ │
│  │  (Session Owner)  │    │  GameplayView     │    │                 │ │
│  └─────────┬─────────┘    └─────────┬───────────┘    └────────┬────────┘ │
│            │                      │                        │          │
│            │  POST start/         │  POST answer           │          │
│            │  next-question       │  SUBSCRIBE             │ SUBSCRIBE│
│            │                      │  (escuchar)             │ (escuchar)│
│            └────────────┬─────────┴────────────┬───────────┘          │
│                         │                      │                      │
└─────────────────────────┼──────────────────────┼──────────────────────┘
                          │                      │
                          ▼                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     NEXT.JS API (Authoritative Server)                   │
│  Prisma → escribe en PostgreSQL                                          │
└─────────────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        SUPABASE REALTIME                                │
│                                                                         │
│   Canales: game-lobby:{sessionId} | gameplay:{sessionId}                 │
│            game-presence:{sessionId} (Presence)                         │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │  • UPDATE en game_sessions → broadcast a todos (start, next)    │   │
│   │  • INSERT en responses → broadcast a todos                       │   │
│   │  • UPDATE en players (score) → broadcast a todos                │   │
│   │  • Presence: host/players track; host ausente 20s → end-because- │   │
│   │    host-left                                                     │   │
│   └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     SUPABASE DATABASE (PostgreSQL)                       │
│                                                                         │
│   game_sessions                                                         │
│   ├── id                                                                │
│   ├── status (lobby / playing / finished)                               │
│   ├── end_reason (host_left, etc.)                                     │
│   ├── current_question (0, 1, 2...)                                    │
│   ├── current_question_started_at  ← timer autoritativo                 │
│   └── host_id                                                           │
│                                                                         │
│   players                                                               │
│   ├── session_id                                                        │
│   ├── name                                                              │
│   └── score                                                             │
│                                                                         │
│   responses                                                             │
│   ├── session_id                                                        │
│   ├── player_id                                                         │
│   ├── question_id                                                       │
│   ├── answer                                                            │
│   ├── is_correct                                                        │
│   ├── points                                                            │
│   └── time_taken                                                        │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## Flujo Real-Time Paso a Paso

```mermaid
sequenceDiagram
    participant H as Host
    participant S as Supabase
    participant P1 as Jugador 1
    participant P2 as Jugador 2

    Note over H,P2: HOST INICIA EL JUEGO
    H->>S: POST /api/.../start → UPDATE game_sessions status=playing
    S-->>P1: 🔔 game_sessions UPDATE
    S-->>P2: 🔔 game_sessions UPDATE
    P1->>P1: Lobby: redirige a /game/play
    P2->>P2: Lobby: redirige a /game/play

    Note over H,P2: PREGUNTA 1 INICIA (timer desde current_question_started_at)
    H->>S: POST /api/.../next-question → UPDATE current_question, current_question_started_at
    S-->>P1: 🔔 Pregunta cambió
    S-->>P2: 🔔 Pregunta cambió

    Note over H,P2: JUGADORES RESPONDEN
    P1->>S: POST /api/.../answer → INSERT response
    S-->>H: 🔔 responses INSERT
    S-->>P2: 🔔 responses INSERT

    P2->>S: POST /api/.../answer → INSERT response
    S-->>H: 🔔 responses INSERT
    S-->>P1: 🔔 responses INSERT

    Note over H,P2: HOST AVANZA → REVEAL / SIGUIENTE PREGUNTA
    H->>S: POST /api/.../next-question
    S-->>P1: 🔔 game_sessions UPDATE
    S-->>P2: 🔔 game_sessions UPDATE

    Note over H,P2: SI HOST ABANDONA (Session Owner)
    P1->>P1: Presence: host no visto 20s
    P1->>S: POST /api/.../end-because-host-left
    S-->>H: 🔔 status=finished, end_reason=host_left
    S-->>P2: 🔔 status=finished, end_reason=host_left
```

**Patrones:** **Session Owner** = host dueño; si sale de Presence → sesión termina para todos. **Authoritative Server** = estado y timer en Postgres; clientes solo escuchan y calculan tiempo restante desde `current_question_started_at`.

---

## 1. Patrones de diseño relevantes

### 1.1 Session Owner / Leader (dueño de la sesión)

**Qué es:** Una sesión tiene un único “dueño” (el host). Si el dueño abandona (cierra pestaña, pierde conexión), la sesión debe considerarse inválida y todos los participantes deben ser llevados a un estado final (p. ej. “El host abandonó la partida” o redirección a resultados/cerrado).

**Estado actual:** Implementado. Se usa **Supabase Realtime Presence** en el canal `game-presence:{sessionId}`: el host hace track en `facilitator-view`, los jugadores en `gameplay-view`. Si el host no aparece en Presence durante 20 s, cualquier jugador llama a `POST /api/game/sessions/[id]/end-because-host-left`, que marca la sesión como `finished` con `endReason: 'host_left'` y cierra todas las sesiones del challenge. Los clientes reciben el cambio por Realtime y redirigen a `/game/ended?endReason=host_left` con el mensaje "El host abandonó la partida".

---

### 1.2 Authoritative Server (servidor como fuente de verdad)

**Qué es:** El estado que debe ser consistente entre todos los clientes (p. ej. tiempo restante de la pregunta) lo define el servidor. Los clientes solo calculan en base a datos que vienen del servidor (timestamps), no reinician el “reloj” por su cuenta.

**Estado actual:** El **timer es 100 % client-side**:

- Al montar el componente o al recibir “siguiente pregunta” por Realtime, cada cliente pone `timeRemaining = 30` y `questionStartTimeRef = Date.now()`.
- Si un usuario **recarga** o **vuelve a entrar** por el link, `fetchSession` trae la sesión pero el cliente **vuelve a inicializar el timer a 30 segundos**. El reloj no refleja “cuánto tiempo lleva ya la pregunta en el servidor”.

**Problema:** El tiempo no es único ni continuo: cada cliente (y cada recarga) tiene su propio “inicio” de pregunta, por eso “el tiempo se actualiza otra vez” al recargar.

**Qué hace falta:** Que el servidor guarde **cuándo empezó la pregunta actual** (`currentQuestionStartedAt`). El API de sesión debe devolver ese valor. El cliente debe calcular:

- `timeRemaining = max(0, 30 - (now - currentQuestionStartedAt))`  
  (o el límite que definamos) y **no** resetear a 30 en cada carga.

---

## 2. Flujo actual vs flujo deseado

### 2.1 Timer

| Aspecto | Actual | Deseado |
|--------|--------|---------|
| Quién define “inicio de pregunta” | Cada cliente al montar o al recibir evento | Servidor (campo `currentQuestionStartedAt`) |
| Al recargar / reabrir link | Timer vuelve a 30 s | Timer = tiempo restante real según servidor |
| Avance de pregunta | Host avanza → Realtime → clientes ponen otra vez 30 s | Servidor actualiza `currentQuestion` y `currentQuestionStartedAt` → clientes calculan tiempo restante desde ese timestamp |

### 2.2 Host abandona

| Aspecto | Actual | Deseado |
|--------|--------|---------|
| Host cierra pestaña / pierde conexión | ~~Nada~~ | Sesión se cierra (`status = finished`, `endReason = host_left`); todos ven “El host abandonó la partida” |
| Quién cierra la sesión | ~~Solo cuando el host hace “Finish game”~~ | También cuando un jugador detecta host ausente en Presence y llama a `end-because-host-left` |

### 2.3 Avance del challenge

- **Correcto hoy:** El host avanza con “Next question” / “Finish game”; el servidor actualiza `currentQuestion` y `status`; Realtime notifica y los clientes actualizan la UI.
- **Falta:** Que el tiempo de la pregunta sea coherente con el servidor (timer autoritativo) y que la caída del host cierre la sesión para todos.

---

## 3. Tecnologías en uso y uso correcto

- **Supabase Realtime (postgres_changes):** Bien usado para sincronizar estado de sesión (status, currentQuestion, jugadores, respuestas). No hay que sustituirlo; sí complementarlo con Presence para “host desconectado”.
- **Supabase Realtime Presence:** No se usa hoy. Es la pieza adecuada para “quién está en el canal de juego” y detectar que el host ya no está.
- **Next.js / React:** El timer está en estado local y se reinicia en cada mount/fetch; debe pasar a derivarse de un timestamp del servidor.
- **Prisma / PostgreSQL:** La fuente de verdad de sesión y preguntas. Falta un campo de timestamp por pregunta actual (`currentQuestionStartedAt`) para el timer autoritativo.

No es un problema de “falta de librería”; es sobre **qué guardamos en el servidor** (timestamp de inicio de pregunta) y **qué lógica añadimos** (Presence + cierre cuando el host falta).

### ¿Por qué Supabase Realtime y no Redis?

- **Stack actual:** Next.js (API Routes) + Supabase (Postgres + Auth + Realtime). Supabase Realtime está integrado con la misma base de datos: cuando una ruta API hace `prisma.gameSession.update(...)`, Postgres notifica a Realtime y este envía el evento por WebSocket a los clientes. No hace falta un bus de mensajes aparte.
- **Redis** se suele usar cuando el backend es propio (sin Supabase), hay varios servidores que necesitan pub/sub, o se quiere cache/sesiones en memoria. Aquí la fuente de verdad es Postgres; Realtime ya escucha cambios y los propaga. Añadir Redis sería una capa extra sin beneficio claro para el MVP.
- **Conclusión:** Para este producto, **Supabase Realtime es la opción adecuada**: un solo servicio, sin desplegar Redis, y los eventos salen directamente de la base. Es óptimo para tiempo real basado en estado en Postgres.

---

## 4. Cambios concretos a implementar

### 4.1 Timer autoritativo (Authoritative Server)

1. **Schema (Prisma):** Añadir a `GameSession`:
   - `currentQuestionStartedAt DateTime?` (cuándo empezó la pregunta actual).
2. **API:**
   - Al **iniciar** el juego (`start`): además de `startedAt`, setear `currentQuestionStartedAt = now`.
   - Al **avanzar** pregunta (`next-question`): al actualizar `currentQuestion`, setear `currentQuestionStartedAt = now`.
   - En **GET session**: incluir `currentQuestionStartedAt` en la respuesta.
3. **Cliente (GameplayView / FacilitatorView):**
   - Al cargar sesión o recibir sesión por Realtime, **no** poner `timeRemaining = 30` ni `questionStartTimeRef = Date.now()`.
   - Calcular: si hay `currentQuestionStartedAt`,  
     `timeRemaining = max(0, 30 - floor((Date.now() - new Date(currentQuestionStartedAt)) / 1000))`.  
     Si no hay valor (sesiones viejas), fallback a 30.
   - El countdown local sigue siendo “cada segundo restar 1” para la UI, pero el **valor inicial** (y el que se usa al montar/recargar) viene de ese cálculo.
   - Así, al recargar o reabrir el link, el tiempo mostrado es el que corresponde al servidor y el avance de pregunta sigue siendo el mismo para todos.

### 4.2 Host abandonó la sesión (Session Owner)

1. **Presence en el canal de juego:** En el canal Realtime de la sesión (p. ej. `gameplay:sessionId`), el host (y opcionalmente los jugadores) envían Presence con su `userId` (host) o `playerId`. Así todos ven “quién está”.
2. **Detección en cliente:** Cada cliente (o al menos los no-host) comprueba periódicamente (p. ej. cada 10 s): “¿el `userId` del host sigue en Presence?”. Si el host no aparece durante un umbral (p. ej. 20–30 s), se considera que abandonó.
3. **API para cerrar sesión:** Nuevo endpoint, p. ej. `POST /api/game/sessions/[id]/end-because-host-left`, que:
   - Verifique que la sesión existe y está en `playing` o `lobby`.
   - Verifique que el llamador es un jugador de la sesión (o cualquier autenticado para MVP).
   - Marque la sesión como `finished` (y opcionalmente guarde un motivo “host_left” en metadata si se desea).
   - Opcionalmente llame a `closeAllSessionsForChallenge(challengeId)` para cerrar todas las sesiones del mismo challenge.
4. **Cliente:** Cuando se detecta “host dejó Presence” por el umbral, llamar a ese endpoint. Realtime notificará el cambio de `status` a todos; los clientes ya tienen lógica para redirigir a resultados o “enlace no válido” cuando la sesión está `finished`.
5. **Mensaje al usuario:** En la página de “enlace no válido” (o en resultados), si el cierre fue por “host_left”, se puede mostrar un mensaje tipo “El host abandonó la partida” (requeriría guardar ese motivo en sesión o en un campo derivado).

---

## 5. Resumen

- **Problema 1 – Timer que “se actualiza” al recargar:** El servidor no era la fuente de verdad del inicio de la pregunta. Solución: **Authoritative Server** con `currentQuestionStartedAt` y cálculo de tiempo restante en cliente a partir de ese valor.
- **Problema 2 – Si el host cae, los demás siguen en la partida:** No había patrón **Session Owner**. Solución: **Presence** + detección de “host ausente” + API que cierra la sesión y, si se desea, todas las del mismo challenge.
- **Tecnologías:** Las que usamos (Supabase Realtime, Next.js, Prisma) son adecuadas; el ajuste es de **modelo de datos** (timestamp de pregunta) y **lógica** (Presence + cierre por host ausente), no de añadir otra librería distinta.

Este documento sirve como referencia para implementar los cambios anteriores y para revisar que el flujo (crear challenge → compartir link → jugar → host avanza / host abandona / recarga) cumpla con los patrones Session Owner y Authoritative Server.

---

## 6. Análisis de diseño (Backend Architect)

Evaluación de si la arquitectura actual es la más adecuada para el proyecto y cómo se relaciona con patrones de diseño clásicos (referencia: [Refactoring.Guru](https://refactoring.guru/)).

### 6.1 Patrones que estamos usando (y cómo encajan)

| Concepto nuestro | Patrón formal (Refactoring.Guru) | Uso en Cyb3rChallenge |
|------------------|----------------------------------|-------------------------|
| **Realtime broadcast** | [Observer](https://refactoring.guru/design-patterns/observer) (Event-Subscriber) | El **publisher** es el estado en Postgres (game_sessions, players, responses). **Subscribers** son los clientes (Host, Invitados) que se suscriben a canales por `sessionId`. Supabase Realtime implementa el mecanismo de suscripción y notificación; no acoplamos el “publisher” a tipos concretos de cliente. Encaja con *“subscription mechanism to notify multiple objects about any events”*. |
| **status: lobby → playing → finished** | [State](https://refactoring.guru/design-patterns/state) (máquina de estados finita) | La sesión tiene un estado explícito (`lobby` \| `playing` \| `finished`) y las APIs validan transiciones (start solo en lobby, next-question solo en playing, end-because-host-left en lobby o playing). Hoy está implementado con **condicionales por estado** en cada ruta (if status !== 'lobby'…). Es una FSM clara; no usamos clases Estado separadas porque tenemos pocos estados y la lógica no es tan voluminosa (Refactoring.Guru: *“can be overkill if a state machine has only a few states”*). |
| **Session Owner** | Patrón de dominio / arquitectura | Un único dueño (host) por sesión; si abandona, la sesión termina para todos. No es un patrón GoF estándar; es una **regla de negocio** implementada con Presence + API. La decisión de “una sola fuente de verdad + un dueño” es coherente con el dominio. |
| **Authoritative Server** | Patrón de arquitectura (juegos/tiempo real) | La base de datos (Postgres) es la única fuente de verdad del estado y del tiempo (`currentQuestionStartedAt`). Los clientes no deciden el “inicio” de la pregunta; lo derivan del servidor. Evita desincronización y trampas por reloj local. |

### 6.2 ¿Es el mejor diseño para este proyecto?

**Sí, para el MVP y el tipo de producto:**

1. **Observer vía Supabase Realtime**  
   Encaja con el problema: muchos clientes deben reaccionar a cambios de estado (inicio de partida, siguiente pregunta, respuestas, fin). Un bus pub/sub sobre la misma base que ya usamos evita duplicar estado y mantiene una sola fuente de verdad. No hace falta Redis ni otro bus mientras el estado viva en Postgres.

2. **State implícito (campo + condicionales)**  
   Con tres estados (lobby, playing, finished) y transiciones acotadas, una FSM con `status` y validaciones en API es suficiente. Extraer clases `LobbyState`, `PlayingState`, `FinishedState` (patrón State “puro”) añadiría complejidad sin beneficio claro en este alcance.

3. **Session Owner + Authoritative Server**  
   Refuerzan la misma idea: el servidor y el host son los que mandan; los clientes observan y reaccionan. Eso simplifica razonamiento y evita estados inconsistentes entre jugadores.

4. **API REST + Realtime**  
   Las mutaciones (start, next-question, answer, end-because-host-left) pasan por la API; la sincronización es por eventos. Separa bien “quién escribe” (API) de “quién notifica” (Realtime), alineado con buenas prácticas de backend.

### 6.3 Posibles mejoras (sin cambiar de patrón)

- **Validación de transiciones de estado centralizada:** Hoy cada ruta comprueba `status` por su cuenta. Se podría extraer un pequeño módulo o helpers (`assertSessionInLobby(session)`, `assertSessionPlaying(session)`) para no repetir y documentar las transiciones en un solo lugar.
- **Rate limiting en `end-because-host-left`:** El endpoint es público (invitados sin auth). Un límite por IP o por `sessionId` reduciría abuso (ver CODE_REVIEW_SESSION_OWNER_CHANGES.md).
- **Estado explícito tipo “phase” (opcional):** Si más adelante se necesita distinguir “mostrando pregunta” vs “mostrando reveal” vs “esperando respuestas”, se podría añadir un campo `phase` o reutilizar `currentQuestion` + convención; solo tiene sentido si la UI y las reglas lo exigen.

### 6.4 Conclusión

La arquitectura actual (Session Owner, Authoritative Server, Realtime como Observer sobre Postgres, estado de sesión como FSM con `status`) es **adecuada y bien alineada** con el dominio y con patrones reconocidos (Observer, State implícito). No se recomienda un rediseño grande; las mejoras sugeridas son incrementales (reutilización de validaciones, seguridad, y posible refinamiento de estado si el producto lo pide).
