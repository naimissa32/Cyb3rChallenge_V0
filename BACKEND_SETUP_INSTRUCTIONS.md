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

### Paso 1: Instalar Dependencias

```bash
# Instalar Prisma y cliente
npm install prisma @prisma/client --save

# O si usas pnpm
pnpm add prisma @prisma/client
```

### Paso 2: Inicializar Prisma (si no se hizo automáticamente)

```bash
npx prisma init --datasource-provider sqlite
```

**Nota**: El schema ya está creado en `prisma/schema.prisma`. Si Prisma crea un schema nuevo, reemplázalo con el existente.

### Paso 3: Configurar Variables de Entorno

Crear o actualizar `.env`:

```env
# Database
DATABASE_URL="file:./dev.db"

# Para producción, usar PostgreSQL:
# DATABASE_URL="postgresql://user:password@localhost:5432/cyb3rchallenge?schema=public"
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

- **SQLite para desarrollo**: Se usa SQLite por simplicidad. Para producción, cambiar a PostgreSQL.
- **Prisma Client**: Se genera automáticamente después de `prisma generate`
- **Migraciones**: Usar `prisma migrate dev` para desarrollo, `prisma migrate deploy` para producción

---

**Última actualización**: 2025-02-15
