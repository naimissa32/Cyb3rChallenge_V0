# Backend Setup Instructions

## ✅ Completado

### 1. Agentes Backend Creados
Se han creado los siguientes agentes especializados:

- **Backend Architect** (`.cursor/rules/backend-architect.md`)
  - Coordina toda la arquitectura backend
  - Diseña APIs y estructura de base de datos
  
- **Database Specialist** (`.cursor/rules/database-specialist.md`)
  - Maneja schema, migraciones y queries
  
- **AI/LLM Integration Specialist** (`.cursor/rules/ai-llm-specialist.md`)
  - Integra LLMs para generación de challenges
  - Implementa RAG (Retrieval-Augmented Generation)
  
- **Research Agent** (`.cursor/rules/research-agent.md`)
  - Busca vulnerabilidades y CVEs actuales
  - Integra fuentes de seguridad
  
- **WebSocket Specialist** (`.cursor/rules/websocket-specialist.md`)
  - Implementa comunicación en tiempo real
  - Maneja sesiones de juego multijugador

### 2. Plan de Desarrollo
Plan completo creado en `.cursor/plans/backend-development-plan.md` con:
- 6 fases de desarrollo
- Arquitectura técnica detallada
- Esquema de base de datos
- Flujos principales

### 3. Schema de Base de Datos
Schema Prisma creado en `prisma/schema.prisma` con:
- Tabla `Challenge`
- Tabla `Question`
- Tabla `Option`
- Tabla `GameSession`
- Tabla `Player`
- Tabla `Response`

### 4. Tipos TypeScript
Tipos creados en:
- `types/challenge.ts` - Tipos de challenges
- `types/game.ts` - Tipos de juego
- `types/api.ts` - Tipos de API responses

### 5. Validaciones Zod
Schemas de validación creados en:
- `lib/validations/challenge.ts`
- `lib/validations/game.ts`

### 6. Cliente de Base de Datos
Cliente Prisma configurado en `lib/db/client.ts`

---

## 🚀 Próximos Pasos (Ejecutar Manualmente)

### Paso 1: Crear Proyecto en Supabase

1. Ir a [supabase.com](https://supabase.com) y crear cuenta
2. Crear nuevo proyecto
3. Anotar:
   - Project URL
   - Anon/Public Key
   - Service Role Key
   - Database password

### Paso 2: Instalar Dependencias

```bash
# Instalar Supabase y Prisma
pnpm add @supabase/supabase-js @supabase/ssr
pnpm add prisma @prisma/client

# O si usas npm
npm install @supabase/supabase-js @supabase/ssr prisma @prisma/client
```

### Paso 3: Configurar Variables de Entorno

Crear o actualizar `.env.local`:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://[PROJECT-REF].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Database (Connection string de Supabase)
# Obtener de: Supabase Dashboard → Settings → Database → Connection string
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres"

# OpenAI (para generación de challenges)
OPENAI_API_KEY=your-openai-key
```

### Paso 4: Generar Cliente Prisma y Crear Migración

```bash
# Generar cliente Prisma
npx prisma generate

# Crear y aplicar migración inicial
npx prisma migrate dev --name init
```

### Paso 5: Verificar Instalación

```bash
# Abrir Prisma Studio (opcional, para ver la DB)
npx prisma studio

# O usar Supabase Dashboard
# Ir a: https://supabase.com/dashboard/project/[PROJECT-REF]/editor
```

---

## 📁 Estructura Creada

```
/
├── .cursor/
│   ├── rules/
│   │   ├── backend-architect.md
│   │   ├── database-specialist.md
│   │   ├── ai-llm-specialist.md
│   │   ├── research-agent.md
│   │   └── websocket-specialist.md
│   ├── agents/
│   │   ├── backend-architect/
│   │   ├── database-specialist/
│   │   ├── ai-llm-specialist/
│   │   ├── research-agent/
│   │   └── websocket-specialist/
│   └── plans/
│       └── backend-development-plan.md
├── prisma/
│   └── schema.prisma          ✅ Creado
├── lib/
│   ├── db/
│   │   └── client.ts          ✅ Creado
│   └── validations/
│       ├── challenge.ts       ✅ Creado
│       └── game.ts            ✅ Creado
└── types/
    ├── challenge.ts           ✅ Creado
    ├── game.ts                ✅ Creado
    └── api.ts                 ✅ Creado
```

---

## 🎯 Siguiente Fase: Implementar API Routes

Una vez completados los pasos anteriores, podemos proceder a:

1. **Crear estructura de API Routes** (`app/api/`)
2. **Implementar CRUD de Challenges** (`/api/challenges`)
3. **Implementar sistema de generación con IA** (`/api/challenges/generate`)
4. **Implementar sistema de juego** (`/api/game/sessions`)

---

## 📝 Notas

- **Supabase**: Servicio principal que incluye PostgreSQL + Auth + Real-time
- **Prisma**: ORM sobre Supabase PostgreSQL (type safety + migrations)
- **Prisma Client**: Se genera automáticamente después de `prisma generate`
- **Migraciones**: Usar `prisma migrate dev` para desarrollo, `prisma migrate deploy` para producción
- **Connection String**: Obtener de Supabase Dashboard → Settings → Database
- **Free Tier**: Supabase ofrece 500MB DB, 1GB storage - perfecto para MVP

---

**Última actualización**: 2025-02-15
