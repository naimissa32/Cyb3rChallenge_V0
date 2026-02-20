# Especificación de Gameplay - Análisis de Mejores Prácticas de la Industria

## Objetivo

Este documento actualiza la especificación del gameplay de Cyb3rChallenge incorporando:

1. Análisis comparativo con plataformas líderes (Kahoot, Mentimeter, Quizizz)
2. Estrategias de manejo de tiempo basadas en mejores prácticas
3. Modos de participación del host (jugar vs observar)
4. Análisis de autenticación vs jugadores anónimos
5. Corrección de errores identificados en la especificación anterior
6. Recomendaciones para MVP

---

## 1. Análisis Comparativo con Plataformas Líderes

### 1.1 Kahoot - Modelo de Referencia

**Características Clave**:
- **Timer por pregunta**: 20 segundos (default), configurable 5-120 segundos
- **Host NO juega**: El host solo observa y controla el flujo
- **Jugadores anónimos**: Solo requieren nickname, no autenticación
- **Auto-avance**: Avanza automáticamente cuando timer expira O cuando todos responden (lo que ocurra primero)
- **Speed bonus**: Puntos adicionales por rapidez (más puntos si respondes rápido)
- **Modo asíncrono**: Los jugadores pueden unirse en cualquier momento durante el juego

**Ventajas del Modelo Kahoot**:
- Baja fricción de entrada (solo nickname)
- Host puede enfocarse en facilitar, no competir
- Competencia más justa (host no tiene ventaja)
- Escalable a cientos de jugadores

### 1.2 Mentimeter - Modelo Alternativo

**Características Clave**:
- **Timer configurable**: Por pregunta o tiempo total
- **Host puede participar**: Opción de incluir/excluir host
- **Autenticación opcional**: Puede requerir login o ser anónimo
- **Modo presentación**: Host controla visualmente el flujo
- **Resultados en tiempo real**: Gráficos y estadísticas durante el juego

**Ventajas del Modelo Mentimeter**:
- Flexibilidad en participación del host
- Mejor para presentaciones corporativas
- Visualización de resultados más rica

### 1.3 Quizizz - Modelo Híbrido

**Características Clave**:
- **Timer por pregunta**: 30 segundos default, configurable
- **Host puede jugar**: Opción disponible
- **Modo asíncrono**: Jugadores pueden empezar en diferentes momentos
- **Memes y feedback**: Gamificación más avanzada

---

## 2. Recomendaciones para Cyb3rChallenge (MVP)

### 2.1 Manejo de Tiempo - Estrategia Recomendada

**Recomendación: Timer Fijo Inteligente (MVP Inicial)** ⭐ IMPLEMENTADO

- **Duración base**: 
  - Multiple-choice: **60 segundos**
  - Open-ended (comandos CLI): **90 segundos** (más tiempo para escribir)
- **Ventajas MVP**:
  - Simple de implementar
  - No requiere UI adicional
  - Funciona bien para la mayoría de casos
  - Fácil de ajustar después

**Post-MVP**: Timer configurable por el host (30-120 segundos)

### 2.2 Auto-Avance - Lógica Implementada

**Lógica Correcta (Basada en Kahoot)**:

```
Avanzar SI:
  - Todos respondieron, O
  - Timer expiró
```

**Implementación**:
1. **Prioridad 1**: Si todos respondieron → avanzar inmediatamente (sin esperar timer)
2. **Prioridad 2**: Si timer expiró → avanzar (incluso si no todos respondieron)

**Razón**: Esto mantiene el ritmo del juego y evita esperas innecesarias.

---

## 3. Modos de Participación del Host

### 3.1 Implementación

Cyb3rChallenge implementa **AMBOS modos**:

1. **"Play with team"** (hostParticipates = true) - Default
   - Host participa como jugador
   - Se crea `Player` entry automáticamente
   - Host aparece en leaderboard
   - Host puede responder preguntas

2. **"Facilitate only"** (hostParticipates = false)
   - Host NO participa como jugador
   - NO se crea `Player` entry
   - Host ve vista de facilitador
   - Host NO aparece en leaderboard
   - Host puede controlar el avance

### 3.2 Vista de Facilitador

**Componente**: `components/game/facilitator-view.tsx`

**Características**:
- Lista de jugadores con estado (respondió/no respondió) en tiempo real
- Progreso: "X/Y jugadores respondieron"
- Timer visible
- Botón "Advance Question" (manual)
- Estadísticas parciales (sin spoilers)
- NO puede responder preguntas
- NO aparece en leaderboard

**Beneficios**:
- Flexibilidad para diferentes casos de uso
- Mejor para entrenamientos corporativos (host facilita)
- Mejor para competencias (host puede participar)

---

## 4. Autenticación vs Anónimo - Análisis

### 4.1 Modelo Implementado: Híbrido

**Host**: **Siempre autenticado** (debe crear challenges) ✅

**Players**: **Anónimos con nickname** (pueden jugar sin login) ✅

**Validación de nombres**:
- Longitud: 1-30 caracteres
- Caracteres permitidos: letras, números, espacios, guiones, underscores
- Filtrar palabras inapropiadas (lista básica)
- Case-insensitive uniqueness

**Ventajas para MVP**:
- Baja fricción (jugadores no necesitan cuenta)
- Fácil de compartir
- Escalable
- Mantiene seguridad (host autenticado)

**Post-MVP**: Opción de autenticarse para guardar progreso

---

## 5. Errores Corregidos

### 5.1 Error 1: Lógica de Auto-Avance ✅ CORREGIDO

**Error**: Especificación anterior no era clara sobre OR vs AND

**Corrección**: Implementado con lógica OR (todos respondieron O timer expiró)

### 5.2 Error 2: Validación de Pregunta Actual ✅ CORREGIDO

**Error**: No se validaba que la pregunta que se está respondiendo sea la `currentQuestion`

**Corrección**: Agregada validación en `/api/game/sessions/[id]/answer`:
```typescript
const currentQuestionId = gameSession.challenge.questions[currentQuestionIndex]?.id
if (questionId !== currentQuestionId) {
  return error('Cannot answer a question that is not currently active')
}
```

### 5.3 Error 3: Host Player Creation ✅ CORREGIDO

**Error**: No estaba claro cuándo se crea el player del host

**Corrección**: 
- Si `hostParticipates = true`: Crear player al iniciar juego
- Si `hostParticipates = false`: NO crear player

### 5.4 Error 4: Timer Reset en Cambio de Pregunta ✅ CORREGIDO

**Corrección**: Implementado reset automático según tipo de pregunta:
- Multiple-choice: 60s
- Open-ended: 90s

### 5.5 Error 5: Manejo de Desconexiones ✅ DOCUMENTADO

**Comportamiento**:
- Si jugador se desconecta, puede reconectarse
- Al reconectar, carga el estado actual (pregunta actual, si ya respondió, etc.)
- Si se desconecta y no responde antes de que avance, se marca como "no respondido" (0 puntos)

---

## 6. Estados del Juego

### 6.1 Estados de GameSession

Un `GameSession` puede estar en uno de tres estados:

1. **`lobby`** (Estado inicial)
   - La sesión ha sido creada pero el juego no ha comenzado
   - Los jugadores pueden unirse
   - El host puede ver la lista de jugadores
   - El host puede iniciar el juego cuando haya al menos 1 jugador

2. **`playing`** (Juego en curso)
   - El juego ha comenzado
   - Los jugadores están respondiendo preguntas
   - El `currentQuestion` indica la pregunta actual (0-indexed)
   - No se pueden unir nuevos jugadores

3. **`finished`** (Juego terminado)
   - Todas las preguntas han sido respondidas
   - El juego ha terminado
   - Los resultados están disponibles
   - No se pueden realizar más acciones

### 6.2 Transiciones de Estado

```
lobby → playing (cuando host hace clic en "Start Game")
playing → finished (cuando se completa la última pregunta)
```

**Regla crítica**: No se puede retroceder de un estado a otro (ej: `playing` → `lobby` no está permitido).

---

## 7. Flujo Completo del Gameplay

### 7.1 Fase 1: Creación de Sesión de Juego

**Actor**: Host (usuario autenticado que creó el challenge)

**Proceso**:
1. Host crea o selecciona un challenge existente
2. Host elige modo de participación:
   - "Play with team" (hostParticipates = true) - Default
   - "Facilitate only" (hostParticipates = false)
3. Host hace clic en "Play Now"
4. Sistema crea un `GameSession` con:
   - `status = 'lobby'`
   - `currentQuestion = 0`
   - `hostId = userId` del host
   - `hostParticipates = true/false` (según elección)
   - `challengeId = id` del challenge seleccionado
5. Sistema genera un link de invitación: `/game/lobby/{sessionId}`
6. Host es redirigido a `/game/lobby/{sessionId}`

**Validaciones**:
- El challenge debe existir
- El challenge debe tener al menos 1 pregunta
- El usuario debe estar autenticado
- Rate limiting: máximo 10 sesiones por hora por usuario

**Archivos relacionados**:
- `app/api/game/sessions/route.ts` (POST)
- `components/challenge/challenge-preview.tsx` (handlePlayNow)

---

### 7.2 Fase 2: Lobby (Espera de Jugadores)

**Actores**: Host y Guests

**Vista del Host**:
- Ve lista de jugadores unidos
- Ve link de invitación (puede copiarlo)
- Botón "Start Game" (habilitado cuando hay ≥1 jugador)
- Si el juego ya comenzó, es redirigido automáticamente a gameplay

**Vista del Guest**:
- Ve lista de jugadores unidos
- Ve link de invitación
- Formulario para ingresar nombre y unirse
- Mensaje "Waiting for host to start the game..." si ya está unido

**Proceso de Unión (Guest)**:
1. Guest ingresa nombre (1-30 caracteres, validado)
2. Guest hace clic en "Join Game"
3. Sistema valida:
   - El nombre no está vacío
   - El nombre es único en la sesión (case-insensitive)
   - El nombre pasa validación de caracteres y palabras inapropiadas
   - La sesión está en estado `lobby`
4. Sistema crea un `Player` con:
   - `sessionId = sessionId`
   - `name = nombre sanitizado`
   - `score = 0`
   - `joinedAt = now()`
5. Sistema notifica a todos los jugadores vía Realtime (INSERT en tabla `players`)
6. La lista de jugadores se actualiza en tiempo real

**Proceso de Inicio (Host)**:
1. Host hace clic en "Start Game"
2. Sistema valida:
   - El usuario es el host (`hostId === userId`)
   - La sesión está en estado `lobby`
   - Hay al menos 1 jugador en la sesión (o host participa)
   - El challenge tiene al menos 1 pregunta
3. Si `hostParticipates = true` y el host no tiene un `Player` entry, se crea automáticamente
4. Si `hostParticipates = false`, NO se crea player para el host
5. Sistema actualiza `GameSession`:
   - `status = 'playing'`
   - `startedAt = now()`
   - `currentQuestion = 0`
6. Sistema notifica a todos los jugadores vía Realtime (UPDATE en tabla `game_sessions`)
7. Todos los jugadores son redirigidos automáticamente:
   - Host (si no participa) → `/game/play/{sessionId}` (FacilitatorView)
   - Host (si participa) → `/game/play/{sessionId}` (GameplayView)
   - Guests → `/game/play/{sessionId}` (GameplayView)

**Validaciones**:
- No se puede unir a una sesión en estado `playing` o `finished`
- No se puede iniciar un juego sin jugadores (a menos que host participe)
- El nombre del jugador debe ser único por sesión
- El nombre del jugador debe pasar validación de contenido

**Archivos relacionados**:
- `components/game/game-lobby.tsx`
- `app/api/game/sessions/[id]/join/route.ts` (POST)
- `app/api/game/sessions/[id]/start/route.ts` (POST)
- `lib/utils/player-name-validator.ts`

---

### 7.3 Fase 3: Gameplay (Respondiendo Preguntas)

**Actores**: 
- Host (si participa) y Guests → `GameplayView`
- Host (si facilita) → `FacilitatorView`

#### 7.3.1 Vista del Jugador (GameplayView)

**Layout**:
- **Panel izquierdo**: Chat del "Security Lead" con el escenario y mensajes
- **Panel derecho**: Pregunta actual, opciones/respuesta, timer, puntuación
- **HUD superior**: Timer (MM:SS), Puntuación (pts), Progreso (Question X / Y)

#### 7.3.2 Vista del Facilitador (FacilitatorView)

**Layout**:
- **Panel izquierdo**: 
  - Lista de jugadores con estado (respondió/no respondió)
  - Progreso: "X/Y jugadores respondieron"
  - Timer visible
  - Botón "Advance Question"
- **Panel derecho**: Pregunta actual (solo lectura, sin opciones de respuesta)

#### 7.3.3 Flujo de una Pregunta

**Carga de Pregunta**:
1. Cuando un jugador entra a `/game/play/{sessionId}`:
   - Sistema carga la sesión desde `/api/game/sessions/{sessionId}`
   - Sistema determina la pregunta actual: `challenge.questions[session.currentQuestion]`
   - Sistema verifica si el jugador ya respondió esta pregunta:
     - Si `playerId` está en `answeredPlayerIds`, setea `isAnswered = true`
     - Si no, setea `isAnswered = false`
   - Sistema inicializa:
     - `timeRemaining = 60` (multiple-choice) o `90` (open-ended)
     - `selectedAnswer = null` (para multiple-choice)
     - `openEndedAnswer = ""` (para open-ended)
     - `questionStartTime = now()`

2. Sistema muestra el escenario en el chat (solo una vez, al inicio del juego)

**Respondiendo una Pregunta**:

**Para Preguntas de Opción Múltiple**:
1. Jugador selecciona una opción (A, B, C, D, etc.)
2. Jugador hace clic en "Submit Answer"
3. Sistema valida:
   - `isAnswered === false` (no ha respondido antes)
   - `selectedAnswer !== null` (ha seleccionado una opción)
   - `session.status === 'playing'` (el juego está activo)
   - `playerId !== null` (el jugador está identificado)
4. Sistema setea `isAnswered = true` **inmediatamente** (previene doble submit)
5. Sistema calcula `timeTaken = now() - questionStartTime`
6. Sistema envía POST a `/api/game/sessions/{sessionId}/answer` con:
   ```json
   {
     "questionId": "question_id",
     "playerId": "player_id",
     "answer": 0, // índice de la opción seleccionada
     "timeTaken": 15 // segundos
   }
   ```
7. Backend valida:
   - La sesión existe y está en estado `playing`
   - El jugador existe en la sesión
   - La pregunta existe en el challenge
   - La pregunta que se está respondiendo es la `currentQuestion` (NUEVA VALIDACIÓN)
   - El jugador **NO** ha respondido esta pregunta antes (verifica en tabla `responses`)
8. Backend valida la respuesta usando `validateAnswer()`
9. Backend calcula el puntaje usando `calculateScore()`
10. Backend guarda la respuesta en tabla `responses`
11. Backend actualiza el score del jugador si la respuesta es correcta
12. Sistema muestra feedback en el chat:
    - Si correcto: "✅ Good decision! You contained the incident effectively. (+X points)"
    - Si incorrecto: "⚠️ That approach could lead to evidence loss. Let's review the correct solution."
13. El botón cambia a "Next Question" (solo visible para host que participa) o muestra mensaje de espera

**Para Preguntas de Respuesta Libre (Open-ended)**:
1. Jugador escribe respuesta en el campo de texto (estilo terminal)
2. Jugador hace clic en "Submit Answer"
3. Validaciones similares a multiple-choice
4. Backend valida usando estrategias:
   - Exact match (case-insensitive)
   - Regex pattern matching
   - Keyword matching (para comandos CLI)
   - Fuzzy matching (80% de keywords coinciden)
5. Resto del flujo igual a multiple-choice

**Validaciones Críticas**:
- Un jugador **NO** puede responder la misma pregunta dos veces
- Un jugador **NO** puede responder si el juego no está en estado `playing`
- Un jugador **NO** puede responder si el juego está `finished`
- Un jugador **NO** puede responder una pregunta que no es la actual
- La respuesta debe ser válida (no vacía, opción seleccionada, etc.)

**Archivos relacionados**:
- `components/game/gameplay-view.tsx` (handleSubmitAnswer)
- `components/game/facilitator-view.tsx` (vista de facilitador)
- `app/api/game/sessions/[id]/answer/route.ts` (POST)
- `lib/services/answer-validator.ts`
- `lib/services/scoring-service.ts`

#### 7.3.4 Timer y Auto-avance

**Timer por Pregunta**:
- Duración: 
  - **60 segundos** para multiple-choice
  - **90 segundos** para open-ended
- Se muestra en formato MM:SS en el HUD
- Cuenta regresiva cada segundo
- Se resetea cuando cambia la pregunta (según tipo)

**Comportamiento cuando Timer Expira**:
1. Si el jugador **NO** ha respondido:
   - Sistema envía automáticamente respuesta vacía/null
   - Sistema setea `isAnswered = true`
   - La respuesta se marca como incorrecta (0 puntos)
2. Si el jugador **YA** respondió:
   - No se hace nada (ya respondió)

**Auto-avance de Pregunta**:

El juego avanza automáticamente a la siguiente pregunta cuando se cumple **CUALQUIERA** de estas condiciones:

1. **Todos los jugadores respondieron** (prioridad):
   - El host (o sistema) verifica cada 2 segundos si `currentQuestionResponseCount >= totalPlayers`
   - Si se cumple, el host llama automáticamente a `handleNextQuestion()`
   - Esto ocurre **antes** de que expire el timer si todos responden rápido

2. **Timer expiró** (fallback):
   - Cuando `timeRemaining === 0` y el usuario es el host
   - El host llama automáticamente a `handleNextQuestion()` después de 1 segundo
   - Esto asegura que el juego avance incluso si algunos jugadores no respondieron

**Proceso de Avance (Host)**:
1. Host (o sistema automáticamente) llama a `handleNextQuestion()`
2. Sistema valida:
   - El usuario es el host
   - La sesión está en estado `playing`
   - La sesión **NO** está en estado `finished`
3. Sistema envía POST a `/api/game/sessions/{sessionId}/next-question`
4. Backend valida:
   - El usuario es el host
   - La sesión está en estado `playing`
   - Calcula `nextQuestionIndex = currentQuestion + 1`
5. Si `nextQuestionIndex >= totalQuestions`:
   - Backend actualiza `status = 'finished'`, `finishedAt = now()`
   - Backend retorna `isFinished = true`
   - Sistema redirige a `/results/{sessionId}`
6. Si hay más preguntas:
   - Backend actualiza `currentQuestion = nextQuestionIndex`
   - Backend notifica vía Realtime (UPDATE en `game_sessions`)
   - Todos los jugadores reciben la actualización y cargan la nueva pregunta
   - Sistema resetea estados: `isAnswered = false`, `selectedAnswer = null`, `timeRemaining = 60/90` (según tipo)

**Sincronización en Tiempo Real**:
- Todos los jugadores se suscriben a cambios en `game_sessions` vía Supabase Realtime
- Cuando `currentQuestion` cambia, todos los jugadores reciben la actualización
- Cuando `status` cambia a `finished`, todos son redirigidos a resultados
- Los scores se actualizan en tiempo real cuando un jugador responde

**Archivos relacionados**:
- `components/game/gameplay-view.tsx` (useEffect para timer, auto-advance)
- `components/game/facilitator-view.tsx` (vista de facilitador con auto-advance)
- `app/api/game/sessions/[id]/next-question/route.ts` (POST)
- `app/api/game/sessions/[id]/route.ts` (GET - incluye `answeredPlayerIds`)

---

### 7.4 Fase 4: Resultados

**Actor**: Todos los jugadores (host que participa aparece, host que facilita NO aparece)

**Proceso**:
1. Cuando el juego termina (`status = 'finished'`), todos son redirigidos a `/results/{sessionId}`
2. Sistema carga resultados desde `/api/game/sessions/{sessionId}/results`
3. Sistema muestra:
   - **Leaderboard**: Jugadores ordenados por score (descendente)
   - **Estadísticas por jugador**:
     - Score total
     - Respuestas correctas / Total preguntas
     - Porcentaje de precisión
     - Detalle de cada respuesta (correcta/incorrecta, puntos obtenidos)
   - **Estadísticas generales**:
     - Total de jugadores
     - Score promedio
     - Score más alto
     - Total de preguntas

**Cálculo de Rankings**:
1. Ordenar por `score` (descendente)
2. Si hay empate en score, ordenar por `correctAnswers` (descendente)
3. Si hay empate en ambos, ordenar alfabéticamente por `name`

**Nota**: Si el host está en modo facilitador, NO aparece en el leaderboard.

**Archivos relacionados**:
- `app/results/[sessionId]/page.tsx`
- `components/game/results-view.tsx`
- `app/api/game/sessions/[id]/results/route.ts` (GET)

---

## 8. Reglas de Negocio

### 8.1 Reglas de Acceso

1. **Crear Sesión**: Solo usuarios autenticados pueden crear sesiones
2. **Unirse a Sesión**: Cualquiera con el link puede unirse (no requiere autenticación)
3. **Iniciar Juego**: Solo el host puede iniciar el juego
4. **Avanzar Preguntas**: Solo el host puede avanzar manualmente (auto-avance es automático)
5. **Ver Resultados**: Cualquiera con el link puede ver resultados (público)

### 8.2 Reglas de Respuesta

1. **Una respuesta por pregunta**: Un jugador solo puede responder una vez por pregunta
2. **No se puede cambiar respuesta**: Una vez enviada, la respuesta no se puede modificar
3. **Respuestas tardías**: Si el timer expira, se envía respuesta vacía (0 puntos)
4. **Validación inmediata**: La respuesta se valida y puntúa inmediatamente al enviar
5. **Pregunta actual**: Solo se puede responder la pregunta que está activa (`currentQuestion`)

### 8.3 Reglas de Puntuación

1. **Puntos base**: 100 puntos por respuesta correcta
2. **Puntos por respuesta incorrecta**: 0 puntos
3. **Speed bonus**: Deshabilitado en MVP (puede habilitarse después)
4. **Acumulación**: Los puntos se suman al score total del jugador
5. **Solo respuestas correctas suman puntos**: Las incorrectas no restan puntos

### 8.4 Reglas de Sincronización

1. **Tiempo real obligatorio**: Todos los cambios de estado se propagan vía Realtime
2. **Host como fuente de verdad**: El host controla el avance de preguntas
3. **Auto-sincronización**: Los guests se sincronizan automáticamente cuando el host avanza
4. **Tolerancia a desconexiones**: Si un jugador se desconecta, puede reconectarse y ver el estado actual

### 8.5 Reglas de Participación del Host

1. **Host participa**: Host aparece como jugador, puede responder, aparece en leaderboard
2. **Host facilita**: Host NO aparece como jugador, NO puede responder, NO aparece en leaderboard
3. **Elección del modo**: Se elige al crear la sesión, no se puede cambiar después
4. **Vista diferente**: Host que facilita ve `FacilitatorView`, host que participa ve `GameplayView`

---

## 9. Validaciones por Fase

### 9.1 Validaciones de Creación de Sesión

- [x] Challenge existe
- [x] Challenge tiene al menos 1 pregunta
- [x] Usuario está autenticado
- [x] Rate limit no excedido (10 sesiones/hora)
- [x] `hostParticipates` es boolean (default: true)

### 9.2 Validaciones de Lobby

- [x] Sesión existe
- [x] Sesión está en estado `lobby` (para unirse)
- [x] Nombre de jugador no está vacío
- [x] Nombre de jugador es único en la sesión (case-insensitive)
- [x] Nombre de jugador pasa validación de contenido (longitud, caracteres, inapropiados)
- [x] Hay al menos 1 jugador para iniciar (o host participa)

### 9.3 Validaciones de Gameplay

- [x] Sesión está en estado `playing`
- [x] Jugador existe en la sesión
- [x] Pregunta existe en el challenge
- [x] Jugador no ha respondido esta pregunta antes
- [x] La pregunta que se está respondiendo es la `currentQuestion` (NUEVA)
- [x] Respuesta es válida (no vacía, opción seleccionada, etc.)

### 9.4 Validaciones de Avance

- [x] Usuario es el host
- [x] Sesión está en estado `playing`
- [x] Sesión no está en estado `finished`
- [x] Hay más preguntas o se puede finalizar

---

## 10. Casos de Error y Manejo

### 10.1 Errores Comunes

1. **"Player has already answered this question"**
   - **Causa**: Jugador intenta responder dos veces
   - **Manejo**: Frontend previene con `isAnswered = true`, backend rechaza con 400
   - **UX**: No mostrar error al usuario, solo ignorar el segundo intento

2. **"Game session is not in playing status"**
   - **Causa**: Intento de responder cuando el juego está en `lobby` o `finished`
   - **Manejo**: Backend rechaza con 400, frontend muestra mensaje y redirige si es necesario

3. **"Only the host can start/advance the game"**
   - **Causa**: Guest intenta iniciar o avanzar
   - **Manejo**: Backend rechaza con 403, frontend oculta botones para guests

4. **"Player not found in this session"**
   - **Causa**: `playerId` no existe en la sesión
   - **Manejo**: Backend rechaza con 404, frontend intenta re-obtener `playerId` o redirige a lobby

5. **"Cannot answer a question that is not currently active"** (NUEVO)
   - **Causa**: Jugador intenta responder una pregunta que no es la actual
   - **Manejo**: Backend rechaza con 400, frontend muestra mensaje y recarga sesión

6. **"Name contains inappropriate content"** (NUEVO)
   - **Causa**: Nombre de jugador contiene palabras inapropiadas
   - **Manejo**: Backend rechaza con 400, frontend muestra mensaje de error

### 10.2 Recuperación de Errores

- **Desconexión de Realtime**: Sistema intenta reconectar automáticamente
- **Error de red**: Frontend muestra toast y permite reintentar
- **Estado inconsistente**: Frontend recarga la sesión desde el servidor

---

## 11. Comparación: Nuestro Modelo vs Competencia

| Característica | Kahoot | Mentimeter | Cyb3rChallenge (MVP) |
|----------------|--------|------------|---------------------|
| Timer por pregunta | Configurable (5-120s) | Configurable | Fijo inteligente (60/90s) |
| Host juega | ❌ No | ✅ Opcional | ✅ Opcional (MVP) |
| Jugadores anónimos | ✅ Sí | ✅ Opcional | ✅ Sí (MVP) |
| Auto-avance | ✅ Sí | ✅ Sí | ✅ Sí |
| Speed bonus | ✅ Sí | ❌ No | ❌ No (Post-MVP) |
| Modo asíncrono | ✅ Sí | ❌ No | ❌ No (Post-MVP) |
| Resultados en tiempo real | ✅ Sí | ✅ Sí | ✅ Sí |
| IA Generativa | ❌ No | ❌ No | ✅ Sí (ÚNICO) |
| War Room Experience | ❌ No | ❌ No | ✅ Sí (ÚNICO) |
| Enfoque Ciberseguridad | ❌ No | ❌ No | ✅ Sí (ÚNICO) |

**Ventajas Competitivas de Cyb3rChallenge**:
1. **IA Generativa**: Challenges personalizados automáticamente
2. **Enfoque en Ciberseguridad**: Contenido especializado y actualizado
3. **War Room Experience**: Chat del Security Lead (único)
4. **Flexibilidad del Host**: Puede jugar o facilitar (mejor que Kahoot)

---

## 12. Diagrama de Flujo

```mermaid
flowchart TD
    Start([Host crea challenge]) --> ChooseMode[Elegir modo:<br/>Play/Facilitate]
    ChooseMode --> CreateSession[Crear GameSession<br/>status: lobby<br/>hostParticipates: true/false]
    CreateSession --> Lobby[Lobby: Esperando jugadores]
    Lobby --> JoinGuest[Guest se une<br/>Ingresa nombre validado]
    JoinGuest --> ValidateName{¿Nombre válido<br/>y único?}
    ValidateName -->|No| JoinGuest
    ValidateName -->|Sí| AddPlayer[Crear Player entry]
    AddPlayer --> Lobby
    Lobby --> StartGame[Host: Start Game]
    StartGame --> ValidateStart{¿Validaciones OK?}
    ValidateStart -->|No| Lobby
    ValidateStart -->|Sí| CheckHostMode{¿Host participa?}
    CheckHostMode -->|Sí| CreateHostPlayer[Crear Player para host]
    CheckHostMode -->|No| SkipHostPlayer[NO crear Player]
    CreateHostPlayer --> Playing[status: playing<br/>currentQuestion: 0]
    SkipHostPlayer --> Playing
    Playing --> CheckView{¿Host facilita?}
    CheckView -->|Sí| FacilitatorView[FacilitatorView<br/>Solo observa]
    CheckView -->|No| GameplayView[GameplayView<br/>Juega]
    FacilitatorView --> LoadQuestion[Cargar pregunta actual]
    GameplayView --> LoadQuestion
    LoadQuestion --> SetTimer{Tipo pregunta?}
    SetTimer -->|Multiple-choice| Timer60[Timer: 60s]
    SetTimer -->|Open-ended| Timer90[Timer: 90s]
    Timer60 --> ShowQuestion[Mostrar pregunta]
    Timer90 --> ShowQuestion
    ShowQuestion --> PlayerAnswer[Jugador responde]
    PlayerAnswer --> ValidateAnswer{¿Ya respondió?<br/>¿Pregunta actual?}
    ValidateAnswer -->|No válido| ShowQuestion
    ValidateAnswer -->|Válido| SubmitAnswer[Enviar respuesta<br/>Validar y puntuar]
    SubmitAnswer --> CheckAll{¿Todos respondieron?}
    CheckAll -->|Sí| AutoAdvance[Auto-avanzar]
    CheckAll -->|No| CheckTimer{¿Timer expiró?}
    CheckTimer -->|Sí| AutoAdvance
    CheckTimer -->|No| ShowQuestion
    AutoAdvance --> CheckMore{¿Hay más preguntas?}
    CheckMore -->|Sí| NextQuestion[currentQuestion++]
    NextQuestion --> LoadQuestion
    CheckMore -->|No| Finished[status: finished]
    Finished --> Results[Mostrar resultados<br/>Leaderboard<br/>Host facilitador NO aparece]
    Results --> End([Fin])
```

---

## 13. Checklist de Validación

Usa este checklist para validar que la implementación actual cumple con la especificación:

### Fase 1: Creación
- [x] Host puede crear sesión desde challenge
- [x] Host puede elegir "Play with team" o "Facilitate only"
- [x] Se genera link de invitación único
- [x] Rate limiting funciona (máx 10/hora)

### Fase 2: Lobby
- [x] Host ve lista de jugadores en tiempo real
- [x] Guest puede unirse con nombre único y validado
- [x] Host puede copiar link de invitación
- [x] Host puede iniciar juego con ≥1 jugador
- [x] No se puede unir a juego en `playing` o `finished`

### Fase 3: Gameplay
- [x] Todos los jugadores ven la misma pregunta
- [x] Timer cuenta regresiva: 60s (multiple-choice) o 90s (open-ended)
- [x] Jugador puede responder una vez por pregunta
- [x] No se puede responder pregunta que no es la actual
- [x] Respuesta se valida y puntúa correctamente
- [x] Score se actualiza en tiempo real
- [x] Auto-avance cuando todos responden (OR)
- [x] Auto-avance cuando timer expira (OR)
- [x] Host puede avanzar manualmente
- [x] Guests no pueden avanzar manualmente
- [x] Sincronización en tiempo real funciona
- [x] Si timer expira sin respuesta, se envía respuesta vacía
- [x] Host facilitador ve FacilitatorView
- [x] Host facilitador NO puede responder
- [x] Host facilitador ve estado de todos los jugadores

### Fase 4: Resultados
- [x] Redirección automática cuando juego termina
- [x] Leaderboard muestra jugadores ordenados por score
- [x] Host facilitador NO aparece en leaderboard
- [x] Estadísticas por jugador son correctas
- [x] Detalle de respuestas es visible

### Validaciones
- [x] No se puede responder dos veces la misma pregunta
- [x] No se puede responder si juego no está `playing`
- [x] No se puede responder pregunta que no es la actual
- [x] No se puede avanzar si no eres host
- [x] No se puede iniciar sin jugadores (a menos que host participe)
- [x] Nombres de jugadores son validados (longitud, caracteres, inapropiados)

---

## 14. Archivos de Implementación

### Backend APIs
- `app/api/game/sessions/route.ts` - Crear sesión (con hostParticipates)
- `app/api/game/sessions/[id]/route.ts` - Obtener sesión (con hostParticipates)
- `app/api/game/sessions/[id]/join/route.ts` - Unirse a sesión (con validación mejorada)
- `app/api/game/sessions/[id]/start/route.ts` - Iniciar juego (crea player solo si hostParticipates)
- `app/api/game/sessions/[id]/answer/route.ts` - Enviar respuesta (valida pregunta actual)
- `app/api/game/sessions/[id]/next-question/route.ts` - Avanzar pregunta
- `app/api/game/sessions/[id]/results/route.ts` - Obtener resultados

### Frontend Components
- `components/game/game-lobby.tsx` - Vista de lobby
- `components/game/gameplay-view.tsx` - Vista de gameplay (jugadores)
- `components/game/facilitator-view.tsx` - Vista de facilitador (NUEVO)
- `components/game/results-view.tsx` - Vista de resultados
- `components/challenge/challenge-preview.tsx` - UI para elegir modo de participación

### Services
- `lib/services/answer-validator.ts` - Validación de respuestas
- `lib/services/scoring-service.ts` - Cálculo de puntuación
- `lib/utils/player-name-validator.ts` - Validación de nombres (NUEVO)

### Database Schema
- `prisma/schema.prisma` - Modelos: `GameSession` (con `hostParticipates`), `Player`, `Response`

---

## 15. Mejoras Futuras (Fuera del MVP)

1. **Speed Bonus**: Habilitar bonificación por velocidad
2. **Timer Configurable**: Permitir al host configurar tiempo por pregunta
3. **Pistas (Hints)**: Permitir a jugadores pedir pistas limitadas
4. **Modo Pausa**: Permitir al host pausar el juego
5. **Replay**: Permitir revisar respuestas durante el juego
6. **Estadísticas Avanzadas**: Gráficos, comparativas, etc.
7. **Modo Asíncrono**: Jugadores pueden empezar en diferentes momentos
8. **Autenticación Opcional para Players**: Para guardar progreso personal

---

## 16. Conclusión

Esta especificación actualizada incorpora:

- ✅ Mejores prácticas de la industria (Kahoot, Mentimeter)
- ✅ Corrección de errores identificados
- ✅ Estrategia de tiempo optimizada para MVP (60s/90s)
- ✅ Flexibilidad en participación del host (jugar o facilitar)
- ✅ Modelo híbrido de autenticación (óptimo para MVP)
- ✅ Validaciones mejoradas (nombres, pregunta actual)
- ✅ Vista de facilitador completa

**Estado de Implementación**: ✅ COMPLETADO

Todas las funcionalidades descritas en esta especificación han sido implementadas y están listas para validación.
