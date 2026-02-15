# Backend Development Plan - Cyb3rChallenge MVP

## 🎯 Objetivo

Implementar el backend completo de Cyb3rChallenge para dar funcionalidad a todas las características del MVP, con especial énfasis en el flujo de generación de challenges mediante IA con investigación de vulnerabilidades actuales.

## 📋 Fases del Plan

### Fase 1: Arquitectura y Base de Datos (Semana 1)
**Objetivo**: Establecer la infraestructura base del backend

#### Tareas:
1. **Diseño de Base de Datos**
   - Esquema de tablas (Challenge, Question, Option, GameSession, Player, Response)
   - Relaciones y constraints
   - Índices para performance
   - Migraciones con Prisma/Drizzle

2. **Configuración de Backend**
   - Next.js API Routes estructura
   - Variables de entorno
   - Configuración de base de datos
   - Middleware de autenticación básica

3. **Modelos y Tipos**
   - TypeScript types/interfaces
   - Zod schemas para validación
   - DTOs (Data Transfer Objects)

**Agentes Involucrados**: `backend-architect`, `database-specialist`

---

### Fase 2: API de Challenges (Semana 1-2)
**Objetivo**: CRUD completo de challenges

#### Tareas:
1. **Endpoints de Challenge**
   - `POST /api/challenges` - Crear challenge
   - `GET /api/challenges` - Listar challenges
   - `GET /api/challenges/[id]` - Obtener challenge
   - `PUT /api/challenges/[id]` - Actualizar challenge
   - `DELETE /api/challenges/[id]` - Eliminar challenge

2. **Validación y Errores**
   - Validación con Zod
   - Manejo de errores consistente
   - Respuestas estandarizadas

**Agentes Involucrados**: `backend-architect`, `api-integration-specialist`

---

### Fase 3: Sistema de Investigación y Generación con IA (Semana 2-3)
**Objetivo**: Implementar el flujo completo de generación de challenges con IA

#### Tareas:
1. **Research Agent (Investigación)**
   - Integración con fuentes de vulnerabilidades (CVE databases, security blogs, OWASP)
   - Web scraping/búsqueda de información actualizada
   - Extracción y procesamiento de datos relevantes
   - Cache de resultados de investigación

2. **AI/LLM Integration**
   - Integración con OpenAI/Anthropic API
   - Prompt engineering para generación de challenges
   - RAG (Retrieval-Augmented Generation) con datos de investigación
   - Parsing de respuestas de IA a estructura estándar
   - Manejo de errores y retries

3. **Flujo Completo de Generación**
   ```
   Usuario → Chat Agent → Research → LLM → Parse → Preview → Save
   ```
   - Chat interactivo para recopilar información
   - Proceso de investigación en background
   - Generación con contexto enriquecido
   - Validación y estructuración del output

4. **Endpoints de Generación**
   - `POST /api/challenges/generate` - Iniciar generación
   - `GET /api/challenges/generate/[id]` - Estado de generación
   - `POST /api/challenges/generate/[id]/regenerate` - Regenerar
   - `POST /api/challenges/generate/[id]/edit` - Editar con IA

**Agentes Involucrados**: `ai-llm-specialist`, `research-agent`, `backend-architect`

---

### Fase 4: Sistema de Juego en Tiempo Real (Semana 3-4)
**Objetivo**: Implementar gameplay multijugador en tiempo real

#### Tareas:
1. **Real-time Setup (Supabase Realtime)**
   - Configuración de Supabase Realtime subscriptions
   - Manejo de cambios en PostgreSQL (INSERT, UPDATE, DELETE)
   - Channels para sesiones de juego
   - Sincronización automática con base de datos
   - **Fallback**: Socket.io solo si necesitamos eventos custom no relacionados con DB

2. **Game Session Management**
   - Crear sesión de juego
   - Unirse a sesión (lobby)
   - Iniciar juego
   - Sincronización de preguntas
   - Manejo de respuestas
   - Cálculo de puntajes
   - Leaderboard en tiempo real

3. **Endpoints de Game**
   - `POST /api/game/sessions` - Crear sesión
   - `GET /api/game/sessions/[id]` - Obtener sesión
   - `POST /api/game/sessions/[id]/join` - Unirse
   - `POST /api/game/sessions/[id]/start` - Iniciar
   - `POST /api/game/sessions/[id]/answer` - Enviar respuesta
   - `GET /api/game/sessions/[id]/results` - Resultados

4. **Supabase Realtime Events (PostgreSQL Changes)**
   - `INSERT` en `players` → Jugador se unió
   - `DELETE` en `players` → Jugador salió
   - `UPDATE` en `game_sessions` (status='playing') → Juego iniciado
   - `UPDATE` en `game_sessions` (current_question) → Nueva pregunta
   - `INSERT` en `responses` → Respuesta enviada
   - `UPDATE` en `players` (score) → Actualización de ranking
   - `UPDATE` en `game_sessions` (status='finished') → Juego terminado
   - **Custom Events**: Socket.io solo si necesitamos eventos no relacionados con DB

**Agentes Involucrados**: `websocket-specialist` (Supabase Realtime), `backend-architect`, `gamification-specialist`

---

### Fase 5: Validación de Respuestas y Scoring (Semana 4)
**Objetivo**: Sistema robusto de validación y puntuación

#### Tareas:
1. **Validación de Respuestas**
   - Validación de opción múltiple (comparación directa)
   - Validación de respuesta libre (regex, keywords, fuzzy matching)
   - Validación de comandos CLI (sintaxis, parámetros clave)
   - Manejo de variaciones aceptables

2. **Sistema de Scoring**
   - Puntos base por respuesta correcta
   - Bonificación por velocidad
   - Penalizaciones por respuestas incorrectas (opcional)
   - Cálculo de ranking

3. **Endpoints de Validación**
   - `POST /api/game/validate` - Validar respuesta
   - `GET /api/game/scoring` - Calcular puntaje

**Agentes Involucrados**: `backend-architect`, `gamification-specialist`

---

### Fase 6: Optimización y Testing (Semana 5)
**Objetivo**: Asegurar calidad, performance y confiabilidad

#### Tareas:
1. **Testing**
   - Unit tests para lógica de negocio
   - Integration tests para APIs
   - E2E tests para flujos críticos
   - Load testing para Supabase Realtime subscriptions

2. **Optimización**
   - Caching de resultados de investigación
   - Optimización de queries de DB
   - Rate limiting para APIs
   - Error handling robusto

3. **Documentación**
   - API documentation (OpenAPI/Swagger)
   - Documentación de Supabase Realtime events y PostgreSQL changes
   - Guías de desarrollo

**Agentes Involucrados**: `backend-architect`, todos los especialistas

---

## 🏗️ Arquitectura Técnica

### Stack Tecnológico

#### Backend Core
- **Framework**: Next.js 16+ (App Router con API Routes)
- **Runtime**: Node.js 18+
- **Language**: TypeScript (strict mode)

#### Base de Datos
- **Servicio**: Supabase (PostgreSQL managed + Auth + Real-time)
- **ORM**: Prisma (sobre Supabase PostgreSQL)
- **Database**: Supabase PostgreSQL (desarrollo y producción)
- **Migrations**: Prisma Migrate (compatible con Supabase)
- **Auth**: Supabase Auth (incluido, no requiere NextAuth.js)
- **Real-time**: Supabase Realtime (incluido, reemplaza Socket.io en muchos casos)

#### APIs Externas
- **LLM**: OpenAI GPT-4 / Anthropic Claude
- **Research**: Web scraping, CVE databases, security feeds
- **Real-time**: Supabase Realtime (principal) o Socket.io (si se necesita más control)

#### Validación y Schemas
- **Validation**: Zod
- **Type Safety**: TypeScript + Zod schemas

#### Testing
- **Unit**: Vitest o Jest
- **Integration**: Supertest
- **E2E**: Playwright

### Estructura de Carpetas

```
/
├── app/
│   └── api/                    # Next.js API Routes
│       ├── challenges/
│       │   ├── route.ts        # GET, POST /api/challenges
│       │   ├── [id]/
│       │   │   └── route.ts    # GET, PUT, DELETE /api/challenges/[id]
│       │   └── generate/
│       │       ├── route.ts    # POST /api/challenges/generate
│       │       └── [id]/
│       │           └── route.ts
│       └── game/
│           └── sessions/
│               └── [id]/
│                   └── route.ts
├── lib/
│   ├── db/                     # Database client y queries
│   │   ├── client.ts
│   │   ├── schema.ts
│   │   └── queries/
│   ├── ai/                     # AI/LLM integration
│   │   ├── llm-client.ts
│   │   ├── prompts.ts
│   │   └── parsers.ts
│   ├── research/               # Research agent
│   │   ├── researcher.ts
│   │   ├── sources.ts
│   │   └── cache.ts
│   ├── game/                   # Game logic
│   │   ├── validation.ts
│   │   ├── scoring.ts
│   │   └── session.ts
│   └── supabase/               # Supabase client y realtime
│       ├── client.ts           # Browser client
│       ├── server.ts           # Server client
│       └── realtime.ts         # Realtime subscriptions
├── types/                      # TypeScript types
│   ├── challenge.ts
│   ├── game.ts
│   └── api.ts
└── prisma/                     # Database schema y migrations
    └── schema.prisma
```

---

## 🔄 Flujo Principal: Generación de Challenge

### Diagrama de Flujo

```
1. Usuario inicia chat
   ↓
2. Chat Agent recopila información
   - Tema del challenge
   - Número de preguntas
   - Enfoque (técnico, troubleshooting, etc.)
   - Servicios específicos
   ↓
3. Research Agent busca información
   - Vulnerabilidades recientes
   - CVEs relacionados
   - Artículos de seguridad
   - Casos reales
   ↓
4. Contexto enriquecido preparado
   - Datos de investigación
   - Prompt del usuario
   - Parámetros del challenge
   ↓
5. LLM genera challenge
   - Escenario narrativo
   - Preguntas (MCQ y open-ended)
   - Respuestas correctas
   - Explicaciones
   - Fuentes
   ↓
6. Parser estructura el output
   - Validación de formato
   - Extracción de datos
   - Normalización
   ↓
7. Preview al usuario
   - Edición posible
   - Regeneración posible
   ↓
8. Guardado en DB
   - Challenge completo
   - Metadatos
   - Fuentes de información
```

### Endpoints del Flujo

```typescript
// 1. Iniciar conversación
POST /api/challenges/generate/chat
Body: { message: string, sessionId?: string }
Response: { sessionId: string, response: string, questions?: string[] }

// 2. Completar información y generar
POST /api/challenges/generate
Body: { sessionId: string, parameters: ChallengeParameters }
Response: { generationId: string, status: 'researching' | 'generating' | 'complete' }

// 3. Obtener estado de generación
GET /api/challenges/generate/[generationId]
Response: { 
  status: 'researching' | 'generating' | 'complete' | 'error',
  progress: number,
  currentStep: string,
  challenge?: ChallengeData
}

// 4. Regenerar challenge
POST /api/challenges/generate/[generationId]/regenerate
Body: { modifications: string }

// 5. Editar con IA
POST /api/challenges/generate/[generationId]/edit
Body: { instruction: string, target: 'title' | 'scenario' | 'question' | 'all' }

// 6. Confirmar y guardar
POST /api/challenges/generate/[generationId]/save
Response: { challengeId: string }
```

---

## 🔐 Seguridad y Mejores Prácticas

### Autenticación y Autorización
- JWT tokens para autenticación
- Middleware de autorización
- Rate limiting por usuario

### Validación
- Validación en cliente y servidor
- Sanitización de inputs
- Protección contra SQL injection (ORM)

### Seguridad de APIs
- Rate limiting
- CORS configurado
- Headers de seguridad
- Validación de tipos estrictos

### Manejo de Errores
- No exponer detalles internos
- Logging estructurado
- Error tracking (Sentry opcional)

---

## 📊 Base de Datos - Esquema

### Tablas Principales

```prisma
model Challenge {
  id            String   @id @default(cuid())
  title         String
  scenario      String   @db.Text
  creatorId     String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  status        String   @default("draft") // draft, published, archived
  
  questions     Question[]
  gameSessions  GameSession[]
  
  @@index([creatorId])
  @@index([status])
}

model Question {
  id              String   @id @default(cuid())
  challengeId     String
  type            String   // "multiple-choice" | "open-ended"
  text            String   @db.Text
  correctAnswer   String   // índice para MCQ, texto/pattern para open
  explanation     String   @db.Text
  sources         String[] // URLs de fuentes
  order           Int
  
  challenge       Challenge @relation(fields: [challengeId], onDelete: Cascade)
  options         Option[]
  responses       Response[]
  
  @@index([challengeId])
  @@index([order])
}

model Option {
  id          String   @id @default(cuid())
  questionId  String
  text        String
  order       Int
  
  question    Question @relation(fields: [questionId], onDelete: Cascade)
  
  @@index([questionId])
}

model GameSession {
  id            String   @id @default(cuid())
  challengeId   String
  hostId        String?
  status        String   // "lobby" | "playing" | "finished"
  currentQuestion Int    @default(0)
  startedAt     DateTime?
  finishedAt    DateTime?
  createdAt     DateTime @default(now())
  
  challenge     Challenge @relation(fields: [challengeId], onDelete: Cascade)
  players       Player[]
  responses     Response[]
  
  @@index([challengeId])
  @@index([status])
}

model Player {
  id          String   @id @default(cuid())
  sessionId   String
  name        String
  score        Int      @default(0)
  joinedAt    DateTime @default(now())
  
  session     GameSession @relation(fields: [sessionId], onDelete: Cascade)
  responses   Response[]
  
  @@index([sessionId])
  @@index([score])
}

model Response {
  id          String   @id @default(cuid())
  sessionId   String
  questionId  String
  playerId    String
  answer      String
  isCorrect   Boolean
  points      Int      @default(0)
  answeredAt  DateTime @default(now())
  
  session     GameSession @relation(fields: [sessionId], onDelete: Cascade)
  question    Question @relation(fields: [questionId], onDelete: Cascade)
  player      Player @relation(fields: [playerId], onDelete: Cascade)
  
  @@index([sessionId])
  @@index([questionId])
  @@index([playerId])
}
```

---

## 🚀 Próximos Pasos

1. **Crear agentes backend especializados**
2. **Configurar base de datos y ORM**
3. **Implementar Fase 1 (Arquitectura)**
4. **Implementar Fase 2 (API de Challenges)**
5. **Implementar Fase 3 (IA y Research)**
6. **Implementar Fase 4 (Game en tiempo real)**
7. **Implementar Fase 5 (Validación y Scoring)**
8. **Testing y optimización**

---

## 📝 Notas Importantes

- **MVP Focus**: Priorizar funcionalidad sobre optimización
- **Escalabilidad**: Diseñar pensando en crecimiento futuro
- **Testing**: Escribir tests críticos desde el inicio
- **Documentación**: Mantener documentación actualizada
- **Iteración**: Implementar en iteraciones pequeñas y funcionales

---

**Última actualización**: 2025-02-15
**Versión**: 1.0.0
