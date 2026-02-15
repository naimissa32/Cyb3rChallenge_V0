# Cyb3rChallenge - Workflows y Ejemplos de Delegación

Este documento complementa `AGENTS.md` con workflows detallados y ejemplos de cómo los agentes colaboran.

## 🔄 Workflows Principales

### Workflow 1: Generación de Challenge

```
Usuario: "Quiero crear un challenge sobre AWS IAM + Okta"
    ↓
chat-orchestrator: Guía conversacional
    ├── Recopila parámetros (tema, audiencia, formato)
    ├── Confirma con usuario
    └── Trigger generation
    ↓
research-agent: Investigación de vulnerabilidades
    ├── Query CVE databases (NVD, MITRE)
    ├── Scrape security advisories (CISA, vendor)
    ├── Fetch recent incidents
    ├── Get OWASP/MITRE techniques
    └── Return enriched context
    ↓
ai-llm-specialist: Generación con LLM
    ├── Build prompt with research data
    ├── Call Claude/GPT-4 with RAG
    ├── Parse response to structured format
    ├── Validate technical accuracy
    └── Return challenge preview
    ↓
Usuario: Revisa y aprueba challenge
    ↓
database-specialist: Almacenamiento
    └── Save challenge with relationships (Prisma + Supabase)
    ↓
✅ Challenge listo para jugar
```

### Workflow 2: Sesión de Juego Multijugador

```
Host: Crea sesión de juego
    ↓
websocket-specialist: Setup (Supabase Realtime)
    ├── Create game session in Supabase
    ├── Generate session ID + link
    └── Initialize state
    ↓
Players: Se unen al lobby
    ├── websocket-specialist: Subscribe to players table (Supabase Realtime)
    └── database-specialist: Store player data
    ↓
Host: Inicia juego
    ↓
websocket-specialist: Game loop (Supabase Realtime)
    ├── Update game_sessions.current_question (triggers Realtime)
    ├── All clients receive update via subscription
    ├── Collect answers (store in responses table)
    ├── Validate responses (con database-specialist)
    ├── Calculate scores (con gamification-specialist)
    ├── Update players.score (triggers leaderboard update)
    └── Next question...
    ↓
Game finishes
    ├── Update game_sessions.status = 'finished'
    ├── Show final leaderboard
    └── Store results (database-specialist)
```

### Workflow 3: War Room Experience

```
Player en sesión activa:
    ↓
Frontend: Dual panel layout
    ├── Left: SecurityLeadChat
    └── Right: IncidentConsole
    ↓
websocket-specialist: Eventos War Room (Supabase Realtime)
    ├── Subscribe to war_room_messages table
    ├── chat:security-lead (mensajes del líder)
    ├── chat:alert (alertas críticas)
    ├── incident:state-change (progresión via game_sessions)
    ├── incident:artifact-added (logs, screenshots)
    └── Sincronización automática vía PostgreSQL changes
    ↓
Player: Responde a incidente
    ↓
Validación + Feedback inmediato
    └── Narrativa progresiva (detect → contain → resolve)
```

## 📐 Ejemplos de Delegación

### Ejemplo 1: Diseño de Flujo de Generación

```
Usuario: "Necesito crear el flujo completo de generación de challenge"

backend-architect:
  "Esto involucra múltiples agentes. Voy a coordinar:
  
  1. @chat-orchestrator: Diseña la conversación
     - Qué preguntar
     - En qué orden
     - Cómo confirmar
  
  2. @research-agent: Define fuentes de datos
     - APIs de CVE (NVD, MITRE)
     - Security advisories
     - Caching strategy (Supabase)
  
  3. @ai-llm-specialist: Crea prompts
     - Template de generación
     - RAG con research data
     - Output parsing
  
  4. @database-specialist: Schema de challenges
     - Tabla Challenge, Question, Option
     - Relationships (Prisma)
     - Indexes
  
  Empezamos con chat-orchestrator..."

chat-orchestrator:
  "Consulto @conversational-ui skill...
  
  Propongo este flujo:
  1. Greeting + topic
  2. Focus (technical/vulnerabilities/best-practices)
  3. Audience (junior/mid/senior)
  4. Format (5/10 questions, CLI yes/no)
  5. War Room mode yes/no
  6. Confirmation
  7. Generation with progress
  
  ¿Aprobado?"

Usuario: "Aprobado. Ahora el research agent"

research-agent:
  "Consulto @vulnerability-research skill...
  
  Fuentes configuradas:
  - NVD API: https://services.nvd.nist.gov/rest/json/cves/2.0
  - CISA KEV: https://www.cisa.gov/known-exploited-vulnerabilities-catalog
  - OWASP: https://owasp.org/API-Security/editions/2023/
  
  Caching con Supabase (TTL 24h)
  
  ¿Implemento?"
```

### Ejemplo 2: Implementación de Real-time

```
Usuario: "Necesito implementar el sistema de real-time para game sessions"

websocket-specialist:
  "Para Cyb3rChallenge, usaré Supabase Realtime como principal:
  
  1. Subscribe a cambios en game_sessions table
  2. Subscribe a cambios en players table
  3. Subscribe a cambios en responses table
  4. War Room messages en tabla dedicada
  
  Esto es más simple que Socket.io y está optimizado para Vercel.
  
  ¿Procedo con la implementación?"

database-specialist:
  "Necesito asegurar que las tablas estén optimizadas para Realtime:
  
  - game_sessions: Indexes en status, current_question
  - players: Index en session_id
  - responses: Index en session_id, player_id
  
  También necesitamos tabla war_room_messages para chat.
  
  ¿Creo el schema?"
```

## 🚨 Reglas de Oro

### Para Todos los Agentes

1. **Leer primero, actuar después**
   - SIEMPRE leer AGENTS.md antes de empezar
   - Consultar rules relevantes (`.cursor/rules/`)
   - Validar con backend/frontend architect

2. **Documentar decisiones**
   - Por qué se eligió X approach
   - Trade-offs considerados
   - Referencias usadas

3. **Colaborar, no duplicar**
   - Si otro agente ya maneja algo, delegar
   - Si hay overlap, coordinar
   - Si no estás seguro, preguntar

### Específicas de Cyb3rChallenge

1. **Actualidad es clave**
   - Vulnerabilidades < 1 año preferred
   - Citar fuentes siempre
   - No inventar CVEs

2. **War Room, no Quiz**
   - Experiencia inmersiva > examen tradicional
   - Narrativa > preguntas aisladas
   - Presión realista > tiempo arbitrario

3. **Validación técnica**
   - Research agent valida datos
   - AI specialist no inventa facts
   - Database specialist garantiza integridad

4. **Stack Supabase + Prisma**
   - Usar Supabase Realtime (no Socket.io principal)
   - Usar Prisma ORM (no Drizzle)
   - Optimizar para Vercel

## 📊 Métricas de Éxito

### Frontend
- War Room UX satisfaction > 4.5/5
- Component reusability > 80%
- Lighthouse score > 90

### Backend
- Challenge generation success > 95%
- Generation time < 30 seconds
- Technical accuracy validated
- Real-time latency < 100ms (Supabase Realtime)
- API response time < 200ms

### Overall
- User satisfaction > 4/5
- Challenge quality validated by security team
- Zero hallucinated CVEs
- 99.9% uptime

---

**Versión**: 1.0.0  
**Última actualización**: 2026-02-15  
**Referencia**: Complementa `AGENTS.md`
