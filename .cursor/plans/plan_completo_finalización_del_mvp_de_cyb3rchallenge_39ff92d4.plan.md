---
name: "Plan Completo: Finalización del MVP de Cyb3rChallenge"
overview: "Plan completo y actualizado para finalizar el MVP de Cyb3rChallenge, incluyendo todas las funcionalidades críticas faltantes: Sistema de Juego Completo, Seguridad Crítica, y Páginas Legales. El plan actualiza el BACKEND_DEVELOPMENT_GUIDE.md con fases organizadas por prioridad."
todos:
  - id: phase-17-game-sessions
    content: "Fase 17: Crear APIs de Game Sessions (POST /api/game/sessions, GET /api/game/sessions/[id], POST /api/game/sessions/[id]/join, POST /api/game/sessions/[id]/start)"
    status: completed
  - id: phase-18-gameplay-validation
    content: "Fase 18: Crear APIs de Gameplay y Validación (POST /api/game/sessions/[id]/answer, servicios de validación y scoring, POST /api/game/sessions/[id]/next-question)"
    status: completed
    dependencies:
      - phase-17-game-sessions
  - id: phase-19-results-realtime
    content: "Fase 19: Crear API de Resultados y conectar Supabase Realtime (GET /api/game/sessions/[id]/results, implementar Realtime en GameLobby y GameplayView, conectar ResultsView)"
    status: completed
    dependencies:
      - phase-18-gameplay-validation
  - id: phase-11-security
    content: "Fase 11: Implementar Seguridad Crítica (rate limiting, validación de input, timeouts, error handling seguro)"
    status: completed
  - id: phase-20-legal
    content: "Fase 20: Crear Páginas Legales (/legal/terms y /legal/privacy, agregar links en footer)"
    status: completed
  - id: update-backend-guide
    content: Actualizar BACKEND_DEVELOPMENT_GUIDE.md con las nuevas fases 17-20 y reorganizar por prioridad
    status: completed
isProject: false
---

# Plan Completo: Finalización del MVP de Cyb3rChallenge

## Estado Actual del Proyecto

### Funcionalidades Completadas

- ✅ **Autenticación (Fase 13)**: Login/Signup con Supabase Auth, protección de rutas, persistencia de sesión
- ✅ **Crear Challenge**: Chat conversacional, generación con IA, guardado en BD
- ✅ **Gestión de Challenges (Fase 16)**: Lista, detalle, editar, eliminar - Conectado con backend
- ✅ **Compartir Challenges (Fase 14.3)**: Componente ShareButton, página pública `/challenges/[id]/play`
- ✅ **Optimizaciones (Fase 12)**: Eliminación de llamadas duplicadas, batch inserts en DB

### Funcionalidades Faltantes Críticas para MVP

#### 1. Sistema de Juego Completo (CRÍTICO)

**Estado**: Componentes frontend existen pero usan MOCK_DATA, NO hay APIs backend

**Falta**:

- APIs para Game Sessions (crear, unirse, iniciar)
- APIs para Gameplay (enviar respuestas, validar)
- APIs para Results (obtener resultados, leaderboard)
- Supabase Realtime para sincronización en tiempo real
- Validación de respuestas y sistema de scoring

**Componentes afectados**:

- `components/game/game-lobby.tsx` - Usa MOCK_PLAYERS
- `components/game/gameplay-view.tsx` - Usa MOCK_QUESTIONS, MOCK_CHAT_MESSAGES
- `components/game/results-view.tsx` - Usa MOCK_RESULTS

#### 2. Seguridad Crítica (Fase 11) - NO Implementado

**Estado**: Pendiente desde BACKEND_DEVELOPMENT_GUIDE.md

**Falta**:

- Rate limiting en endpoints críticos
- Validación y sanitización de input
- Timeouts en operaciones largas
- Error handling seguro

#### 3. Páginas Legales (CRÍTICO para lanzamiento)

**Estado**: No existen

**Falta**:

- `/legal/terms` - Términos y Condiciones
- `/legal/privacy` - Política de Privacidad

---

## Fases Pendientes para MVP - Actualizadas

### PRIORIDAD 1: Sistema de Juego Completo (CRÍTICO)

**Tiempo estimado**: 12-16 horas
**Estado**: ⏳ Pendiente
**Bloquea**: Flujo completo de usuario (crear → compartir → jugar → resultados)

#### Fase 17: APIs de Game Sessions

**Objetivo**: Crear APIs backend para gestionar sesiones de juego

**Tareas**:

1. **Crear API `/api/game/sessions` (POST)**

- Crear nueva sesión de juego desde un challenge
- Asociar hostId con usuario autenticado
- Retornar sessionId y link de invitación
- Archivo: `app/api/game/sessions/route.ts`

1. **Crear API `/api/game/sessions/[id]` (GET)**

- Obtener información de sesión (status, players, challenge)
- Incluir datos del challenge y preguntas
- Archivo: `app/api/game/sessions/[id]/route.ts`

1. **Crear API `/api/game/sessions/[id]/join` (POST)**

- Unirse a sesión como jugador
- Crear registro en tabla `players`
- Validar que sesión esté en estado "lobby"
- Archivo: `app/api/game/sessions/[id]/join/route.ts`

1. **Crear API `/api/game/sessions/[id]/start` (POST)**

- Iniciar juego (solo host puede hacerlo)
- Cambiar status de "lobby" a "playing"
- Establecer startedAt
- Archivo: `app/api/game/sessions/[id]/start/route.ts`

**Agentes**: `@backend-architect`, `@database-specialist`

---

#### Fase 18: APIs de Gameplay y Validación

**Objetivo**: Implementar envío de respuestas y validación

**Tareas**:

1. **Crear API `/api/game/sessions/[id]/answer` (POST)**

- Recibir respuesta de jugador
- Validar respuesta (múltiple-choice o open-ended)
- Calcular puntos
- Guardar en tabla `responses`
- Archivo: `app/api/game/sessions/[id]/answer/route.ts`

1. **Crear servicio de validación**

- Validar opción múltiple (comparación directa)
- Validar respuesta libre (regex, keywords, fuzzy matching)
- Validar comandos CLI (sintaxis, parámetros clave)
- Archivo: `lib/services/answer-validator.ts`

1. **Crear servicio de scoring**

- Puntos base por respuesta correcta (100 pts)
- Bonificación por velocidad (opcional para MVP)
- Actualizar score en tabla `players`
- Archivo: `lib/services/scoring-service.ts`

1. **Crear API `/api/game/sessions/[id]/next-question` (POST)**

- Avanzar a siguiente pregunta (solo host)
- Actualizar currentQuestion en GameSession
- Archivo: `app/api/game/sessions/[id]/next-question/route.ts`

**Agentes**: `@backend-architect`, `@gamification-specialist`

---

#### Fase 19: APIs de Resultados y Supabase Realtime

**Objetivo**: Implementar resultados y sincronización en tiempo real

**Tareas**:

1. **Crear API `/api/game/sessions/[id]/results` (GET)**

- Obtener resultados finales de sesión
- Calcular leaderboard (ordenar por score)
- Incluir respuestas de cada jugador
- Archivo: `app/api/game/sessions/[id]/results/route.ts`

1. **Implementar Supabase Realtime en GameLobby**

- Suscribirse a cambios en tabla `players` (INSERT, DELETE)
- Actualizar lista de jugadores en tiempo real
- Archivo: `components/game/game-lobby.tsx`

1. **Implementar Supabase Realtime en GameplayView**

- Suscribirse a cambios en `game_sessions` (status, currentQuestion)
- Suscribirse a cambios en `responses` (respuestas de otros jugadores)
- Sincronizar estado del juego
- Archivo: `components/game/gameplay-view.tsx`

1. **Conectar GameplayView con APIs**

- Reemplazar MOCK_QUESTIONS con fetch de challenge
- Enviar respuestas a `/api/game/sessions/[id]/answer`
- Mostrar feedback inmediato

1. **Conectar ResultsView con API**

- Reemplazar MOCK_RESULTS con fetch de `/api/game/sessions/[id]/results`
- Mostrar leaderboard y estadísticas

**Agentes**: `@websocket-specialist`, `@view-builder`, `@gamification-specialist`

---

### PRIORIDAD 2: Seguridad Crítica (Fase 11)

**Tiempo estimado**: 3-5 horas
**Estado**: ⏳ Pendiente
**Bloquea**: Lanzamiento seguro

#### Fase 11: Seguridad Crítica

**Objetivo**: Implementar medidas de seguridad esenciales antes del lanzamiento

**Tareas**:

1. **Implementar Rate Limiting**

- Crear middleware `lib/middleware/rate-limit.ts`
- Aplicar a `/api/conversation` (10 mensajes/minuto)
- Aplicar a `/api/challenges/generate` (5 challenges/hora por usuario)
- Usar Map en memoria para MVP (o Redis para producción)
- Mensajes de error claros cuando se excede límite

1. **Validación y Sanitización de Input**

- Crear `lib/utils/input-sanitizer.ts`
- Validar longitud máxima (1000 caracteres para mensajes)
- Sanitizar HTML/XSS (usar `DOMPurify` o similar)
- Validar caracteres permitidos
- Sanitizar antes de enviar a LLM (prevenir prompt injection)

1. **Timeouts en Operaciones Largas**

- Agregar timeout a `performResearch()` (30 segundos)
- Agregar timeout a `generateChallenge()` (60 segundos)
- Agregar timeout a API calls externas (10 segundos)
- Usar `Promise.race` con timeout

1. **Error Handling Seguro**

- No exponer errores internos en producción
- No exponer API keys en logs o errores
- No exponer stack traces en producción
- Mensajes de error genéricos para usuarios

**Agentes**: `@cybersecurity-engineer`, `@backend-architect`

---

### PRIORIDAD 3: Páginas Legales

**Tiempo estimado**: 2-3 horas
**Estado**: ⏳ Pendiente
**Bloquea**: Lanzamiento legal

#### Fase 20: Páginas Legales

**Objetivo**: Crear páginas legales requeridas para lanzamiento

**Tareas**:

1. **Crear `/legal/terms`**

- Página de Términos y Condiciones
- Incluir: uso del servicio, responsabilidades, limitaciones
- Archivo: `app/legal/terms/page.tsx`

1. **Crear `/legal/privacy`**

- Política de Privacidad
- Incluir: datos recopilados, uso de datos, cookies, derechos del usuario
- Archivo: `app/legal/privacy/page.tsx`

1. **Agregar links en Footer**

- Agregar links a Términos y Privacidad en footer de todas las páginas
- Archivo: `components/layout/footer.tsx` (o donde esté el footer)

**Agentes**: `@view-builder`, `@ui-designer`

---

## Plan de Ejecución Recomendado

### Día 1: Sistema de Juego (Parte 1)

- **Mañana (4h)**: Fase 17 - APIs de Game Sessions
- **Tarde (4h)**: Fase 18 - APIs de Gameplay y Validación

### Día 2: Sistema de Juego (Parte 2) + Seguridad

- **Mañana (4h)**: Fase 19 - APIs de Resultados y Supabase Realtime
- **Tarde (3h)**: Fase 11 - Seguridad Crítica

### Día 3: Legal + Testing Final

- **Mañana (2h)**: Fase 20 - Páginas Legales
- **Tarde (3h)**: Testing end-to-end del flujo completo

**Total estimado**: 20-24 horas (3 días)

---

## Checklist Final para MVP

### Funcionalidad Core

- Login/Signup funcional
- Crear Challenge funcional
- Listar Challenges funcional
- Editar/Eliminar Challenges funcional
- Compartir Challenges funcional
- **Crear Game Session** - FALTA
- **Unirse a Game Session** - FALTA
- **Jugar Challenge (Gameplay)** - FALTA
- **Ver Resultados y Leaderboard** - FALTA

### Seguridad

- **Rate Limiting** - FALTA
- **Validación de Input** - FALTA
- **Timeouts** - FALTA
- Error Handling Seguro - Parcial

### Legal y Compliance

- **Términos y Condiciones** - FALTA
- **Política de Privacidad** - FALTA

### Integración Frontend-Backend

- ChallengesLibrary conectado
- ChallengeDetail conectado
- **GameLobby conectado** - FALTA
- **GameplayView conectado** - FALTA
- **ResultsView conectado** - FALTA

---

## Archivos a Crear/Modificar

### Nuevos Archivos Backend

- `app/api/game/sessions/route.ts`
- `app/api/game/sessions/[id]/route.ts`
- `app/api/game/sessions/[id]/join/route.ts`
- `app/api/game/sessions/[id]/start/route.ts`
- `app/api/game/sessions/[id]/answer/route.ts`
- `app/api/game/sessions/[id]/next-question/route.ts`
- `app/api/game/sessions/[id]/results/route.ts`
- `lib/services/answer-validator.ts`
- `lib/services/scoring-service.ts`
- `lib/middleware/rate-limit.ts`
- `lib/utils/input-sanitizer.ts`

### Nuevos Archivos Frontend

- `app/legal/terms/page.tsx`
- `app/legal/privacy/page.tsx`

### Archivos a Modificar

- `components/game/game-lobby.tsx` - Conectar con APIs y Supabase Realtime
- `components/game/gameplay-view.tsx` - Conectar con APIs y Supabase Realtime
- `components/game/results-view.tsx` - Conectar con API de resultados
- `lib/research/research-agent.ts` - Agregar timeouts
- `lib/services/chat-orchestrator.ts` - Agregar timeouts y rate limiting
- `app/api/conversation/route.ts` - Agregar rate limiting y validación
- `app/api/challenges/generate/route.ts` - Agregar rate limiting y validación

---

## Notas Importantes

1. **Sistema de Juego es CRÍTICO**: Sin esto, el flujo completo de usuario no funciona (crear → compartir → jugar → resultados)
2. **Seguridad es CRÍTICA**: No lanzar sin rate limiting y validación de input
3. **Legal es REQUERIDO**: Necesario para cumplir con regulaciones (GDPR, etc.)
4. **Supabase Realtime**: Usar como solución principal para sincronización en tiempo real (ya está configurado)
5. **Testing**: Después de cada fase, hacer testing del flujo completo para asegurar que todo funciona

---

## Actualización del BACKEND_DEVELOPMENT_GUIDE.md

Este plan debe agregarse al `BACKEND_DEVELOPMENT_GUIDE.md` como:

- **Fase 17**: APIs de Game Sessions
- **Fase 18**: APIs de Gameplay y Validación
- **Fase 19**: APIs de Resultados y Supabase Realtime
- **Fase 11**: Seguridad Crítica (mover a prioridad 2)
- **Fase 20**: Páginas Legales

Y actualizar la sección "Fases Pendien
