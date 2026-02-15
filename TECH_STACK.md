# Stack Tecnológico - Cyb3rChallenge

## 📋 Resumen Ejecutivo

Stack tecnológico completo para el desarrollo de Cyb3rChallenge, incluyendo frontend, backend, base de datos, APIs externas, testing y deployment.

---

## 🎨 Frontend

### Framework y Runtime
- **Next.js 16.1.6+** - Framework React con App Router
  - Server Components
  - API Routes (para backend)
  - File-based routing
  - Built-in optimizations

- **React 19.2.0** - Biblioteca UI
  - Hooks (useState, useEffect, useContext)
  - Server Components
  - Concurrent rendering

- **TypeScript 5+** - Lenguaje con tipado estático
  - Strict mode habilitado
  - Type safety en todo el código

### Estilos y UI
- **Tailwind CSS 4.1.9** - Framework CSS utility-first
  - PostCSS 8.5
  - Autoprefixer 10.4.20
  - Tailwind Animate 1.0.7

- **shadcn/ui** - Componentes UI basados en Radix UI
  - Componentes accesibles
  - Customizable
  - Type-safe

- **Radix UI** - Componentes primitivos accesibles
  - Dialog, Dropdown, Select, Toast, etc.
  - Totalmente accesible (WCAG AA)

### Gestión de Estado y Formularios
- **React Hooks** - Estado local
  - useState, useEffect, useContext
  - Custom hooks

- **Context API** - Estado compartido
  - Challenge creation flow
  - Active game session
  - User preferences

- **react-hook-form 7.60.0** - Manejo de formularios
  - Validación integrada
  - Performance optimizado

- **@hookform/resolvers 3.10.0** - Resolvers para validación
  - Integración con Zod

### Validación
- **Zod 3.25.76** - Schema validation
  - Runtime type checking
  - Type inference
  - Client y server-side validation

### Utilidades
- **clsx 2.1.1** - Conditional className
- **tailwind-merge 3.3.1** - Merge Tailwind classes
- **class-variance-authority 0.7.1** - Variant management
- **date-fns 4.1.0** - Manipulación de fechas
- **lucide-react 0.454.0** - Iconos

### Componentes Especializados
- **embla-carousel-react 8.5.1** - Carousel component
- **recharts 2.15.4** - Gráficos y visualizaciones
- **cmdk 1.0.4** - Command menu
- **sonner 1.7.4** - Toast notifications
- **vaul 1.1.2** - Drawer component
- **react-resizable-panels 2.1.7** - Paneles redimensionables
- **react-day-picker 9.8.0** - Date picker
- **input-otp 1.4.1** - OTP input

### Temas
- **next-themes 0.4.6** - Dark/light mode
  - System preference detection
  - Persistent theme

### Analytics
- **@vercel/analytics 1.3.1** - Analytics de Vercel

---

## ⚙️ Backend

### Framework y Runtime
- **Next.js API Routes** - Backend integrado
  - RESTful API endpoints
  - Server-side logic
  - Edge functions (opcional)

- **Node.js 18+** - Runtime de JavaScript
  - Async/await
  - ES Modules
  - Built-in APIs

- **TypeScript 5+** - Type safety en backend
  - Strict mode
  - Type inference

### Base de Datos

#### Servicio Principal
- **Supabase** - Backend-as-a-Service
  - PostgreSQL managed (compatible con Prisma)
  - Auth integrado (email, OAuth, etc.)
  - Real-time subscriptions (reemplaza WebSocket)
  - Storage para archivos
  - Row Level Security (RLS)
  - Integración nativa con Vercel
  - Free tier generoso (500MB DB, 1GB storage)

#### ORM
- **Prisma** - ORM sobre Supabase PostgreSQL
  - Type-safe database client
  - Migrations automáticas
  - Prisma Studio (GUI)
  - Query builder type-safe
  - **Compatible con Supabase PostgreSQL**

#### Base de Datos
- **Supabase PostgreSQL** (Desarrollo y Producción)
  - PostgreSQL completo y escalable
  - Managed service (sin gestión de servidor)
  - Backups automáticos
  - Connection pooling incluido
  - **Un solo servicio para DB + Auth + Real-time**

#### Migraciones
- **Prisma Migrate** - Sistema de migraciones
  - Funciona con Supabase PostgreSQL
  - Versionado de schema
  - Rollback support
  - Migrations automáticas

### Validación y Schemas
- **Zod 3.25.76** - Runtime validation
  - API request validation
  - Response validation
  - Type inference automático

### APIs Externas

#### LLM (Large Language Models)
- **OpenAI GPT-4** (Principal)
  - Generación de challenges
  - Chat interactivo
  - RAG (Retrieval-Augmented Generation)
  - JSON mode para structured output

- **Anthropic Claude** (Alternativa)
  - Backup/fallback
  - Comparación de resultados

#### Research Sources
- **CVE Databases**
  - NVD (National Vulnerability Database)
  - MITRE CVE List
  - CVE Details API

- **Security Feeds**
  - OWASP Top 10
  - SANS Security Resources
  - CISA Advisories
  - Security blogs (Krebs, The Hacker News, etc.)

- **Web Scraping** (cuando APIs no disponibles)
  - Cheerio / Puppeteer (opcional)
  - RSS/Atom feed parsing

### Real-time Communication
- **Supabase Realtime** (Principal)
  - Subscriptions a cambios de PostgreSQL
  - Built-in para game sessions
  - Menos código que WebSocket
  - Integrado con Supabase
  - Perfecto para leaderboards y updates

- **Socket.io** (Opcional - Solo si necesitamos más control)
  - WebSocket con fallback
  - Rooms para sesiones
  - Event-based communication
  - Útil si Supabase Realtime no cubre todos los casos

### Caching
- **In-memory Cache** (Node.js Map)
  - Research results
  - Challenge metadata
  - Session data

- **Redis** (Producción - Opcional)
  - Distributed caching
  - Session storage
  - Rate limiting

---

## 🧪 Testing

### Unit Testing
- **Vitest** (Recomendado)
  - Fast execution
  - ESM support
  - Jest-compatible API

- **Jest** (Alternativa)
  - Más maduro
  - Amplia comunidad

### Integration Testing
- **Supertest** - API testing
  - HTTP assertions
  - Test Next.js API routes

### E2E Testing
- **Playwright** (Recomendado)
  - Multi-browser support
  - Auto-waiting
  - Screenshots/videos

- **Cypress** (Alternativa)
  - Developer-friendly
  - Time-travel debugging

### Load Testing
- **k6** (Recomendado)
  - Performance testing
  - WebSocket load testing

- **Artillery** (Alternativa)
  - Más simple
  - YAML-based config

---

## 🛠️ Herramientas de Desarrollo

### Package Manager
- **pnpm 10.x** (Principal)
  - Fast installs
  - Disk space efficient
  - Strict dependency resolution

- **npm** (Fallback)
  - Universal support
  - Más lento

### Linting y Formatting
- **ESLint** - Code linting
  - Next.js config
  - TypeScript support
  - React rules

- **Prettier** (Opcional)
  - Code formatting
  - Consistent style

### Type Checking
- **TypeScript Compiler** - Type checking
  - Strict mode
  - Incremental compilation

### Database Tools
- **Prisma Studio** - Database GUI
  - Visual data browser
  - Query builder

- **DBeaver / pgAdmin** (PostgreSQL)
  - Advanced database management

### API Testing
- **Postman / Insomnia** - API testing
  - Request collection
  - Environment variables

- **curl / httpie** - CLI testing
  - Quick API calls
  - Scripting

### Monitoring y Debugging
- **Console.log** - Basic debugging
- **Sentry** (Opcional) - Error tracking
  - Production error monitoring
  - Performance tracking

---

## 🚀 Deployment

### Hosting
- **Vercel** (Recomendado)
  - Next.js optimized
  - Automatic deployments
  - Edge functions
  - Analytics integrado

- **Netlify** (Alternativa)
  - Similar a Vercel
  - Functions support

- **Self-hosted** (Opcional)
  - Docker containers
  - Kubernetes (escalabilidad)

### Database Hosting
- **Supabase** (Recomendado - Ya incluido en stack)
  - PostgreSQL managed
  - Real-time features
  - Auth incluido
  - Storage incluido
  - Integración nativa con Vercel
  - Free tier generoso

- **Vercel Postgres** (Alternativa)
  - Integrado con Vercel
  - Serverless
  - Pero no incluye Auth ni Real-time

- **Railway / Render** (Alternativa)
  - PostgreSQL managed
  - Simple setup
  - Pero requiere servicios adicionales para Auth/Real-time

- **AWS RDS / Google Cloud SQL** (Enterprise)
  - Full control
  - High availability
  - Pero requiere más configuración y servicios adicionales

### Environment Variables
- **.env.local** (Desarrollo)
- **Vercel Environment Variables** (Producción)
- **Secrets management** - API keys, DB credentials

---

## 📦 Dependencias Adicionales Necesarias

### Backend (A instalar)
```bash
# Base de datos y ORM
pnpm add prisma @prisma/client

# Supabase
pnpm add @supabase/supabase-js

# LLM APIs
pnpm add openai
# o
pnpm add @anthropic-ai/sdk

# Research (opcional)
pnpm add cheerio puppeteer
pnpm add rss-parser

# WebSocket (opcional - solo si Supabase Realtime no es suficiente)
pnpm add socket.io

# Utilities
pnpm add date-fns
pnpm add zod  # Ya instalado
```

### Testing (A instalar)
```bash
# Unit testing
pnpm add -D vitest @vitest/ui

# Integration testing
pnpm add -D supertest @types/supertest

# E2E testing
pnpm add -D @playwright/test
```

---

## 🏗️ Arquitectura de Stack

```
┌─────────────────────────────────────────┐
│           Frontend (Next.js)            │
│  ┌──────────────┐  ┌─────────────────┐ │
│  │   React UI   │  │  API Routes     │ │
│  │  Components  │  │  (Backend)      │ │
│  └──────────────┘  └─────────────────┘ │
└─────────────────────────────────────────┘
                    │
        ┌───────────┼───────────┐
        │           │           │
┌───────▼───┐  ┌────▼────┐  ┌──▼────────┐
│  Prisma   │  │  LLM    │  │ WebSocket │
│   ORM     │  │  APIs   │  │  Server   │
└───────┬───┘  └─────────┘  └───────────┘
        │
┌───────▼───────┐
│   Database    │
│ SQLite/Postgres│
└───────────────┘
```

---

## 📊 Comparación de Tecnologías

### Base de Datos: Supabase vs Opciones Alternativas

| Característica | Supabase | Vercel Postgres | Firebase |
|---------------|----------|-----------------|----------|
| **Database** | PostgreSQL | PostgreSQL | Firestore (NoSQL) |
| **Auth** | ✅ Incluido | ❌ Requiere NextAuth | ✅ Incluido |
| **Real-time** | ✅ Incluido | ❌ Requiere Socket.io | ✅ Incluido |
| **Storage** | ✅ Incluido | ❌ Requiere servicio | ✅ Incluido |
| **Vercel Integration** | ✅ Nativa | ✅ Nativa | ⚠️ Manual |
| **Type Safety** | ✅ Con Prisma | ✅ Con Prisma | ⚠️ Limitado |
| **Free Tier** | ✅ Generoso | ⚠️ Limitado | ⚠️ Limitado |
| **Setup** | ✅ Simple | ✅ Simple | ⚠️ Más complejo |

### LLM: OpenAI vs Anthropic

| Característica | OpenAI GPT-4 | Anthropic Claude |
|---------------|--------------|------------------|
| **JSON Mode** | ✅ | ✅ |
| **Context Window** | 128k tokens | 200k tokens |
| **Cost** | Variable | Variable |
| **Speed** | Rápido | Rápido |

### Real-time: Supabase Realtime vs Socket.io

| Característica | Supabase Realtime | Socket.io |
|---------------|-------------------|-----------|
| **Setup** | ✅ Incluido en Supabase | ⚠️ Requiere servidor |
| **PostgreSQL Changes** | ✅ Automático | ❌ Manual |
| **Reconnection** | ✅ Automático | ✅ Automático |
| **Rooms/Channels** | ✅ Built-in | ✅ Built-in |
| **Bundle Size** | Menor | Mayor |
| **Vercel Compatible** | ✅ Optimizado | ⚠️ Requiere configuración |
| **Costo** | ✅ Incluido en Supabase | ⚠️ Servidor adicional |

---

## 🔐 Seguridad

### Autenticación
- **Supabase Auth** (Principal)
  - Email/password
  - OAuth providers (Google, GitHub, etc.)
  - Magic links
  - JWT automático
  - Row Level Security (RLS)
  - **Incluido en Supabase, no requiere servicio adicional**

- **NextAuth.js** (Opcional - Solo si necesitamos más control)
  - Más configuración
  - Útil si necesitamos lógica de auth muy custom

### Validación
- **Zod** - Input validation
- **Sanitization** - XSS prevention
- **Rate Limiting** - API protection

### Secrets Management
- **Environment Variables** - API keys
- **Vercel Secrets** - Production secrets
- **Never commit** - .env files

---

## 📈 Performance

### Optimizaciones Frontend
- **Next.js Image** - Optimized images
- **Code Splitting** - Automatic
- **Server Components** - Reduced bundle
- **Streaming** - Progressive rendering

### Optimizaciones Backend
- **Database Indexing** - Fast queries
- **Caching** - Research results
- **Connection Pooling** - DB connections
- **Rate Limiting** - API protection

---

## 🎯 Stack por Fase de Desarrollo

### Fase 1: MVP (Actual)
- ✅ Next.js + React + TypeScript
- ✅ Tailwind CSS + shadcn/ui
- ✅ Zod validation
- ⏳ Supabase + Prisma
- ⏳ Next.js API Routes

### Fase 2: Backend Completo
- ⏳ Supabase (PostgreSQL + Auth + Real-time)
- ⏳ Prisma ORM sobre Supabase
- ⏳ OpenAI API
- ⏳ Supabase Realtime (game sessions)
- ⏳ Research Agent

### Fase 3: Producción
- ⏳ Vercel deployment
- ⏳ Supabase (escalado automático)
- ⏳ Error tracking (Sentry)
- ⏳ Analytics completo

---

## 📝 Notas Importantes

1. **TypeScript Strict Mode**: Habilitado en todo el proyecto
2. **Package Manager**: Preferir `pnpm` sobre `npm`
3. **Database**: Supabase PostgreSQL (desarrollo y producción)
4. **ORM**: Prisma sobre Supabase (type safety + migrations)
5. **Auth**: Supabase Auth (incluido, no requiere NextAuth)
6. **Real-time**: Supabase Realtime (incluido, reemplaza Socket.io en muchos casos)
7. **API Design**: RESTful conventions
8. **Error Handling**: Consistente en todo el stack
9. **Testing**: Unit → Integration → E2E
10. **Security**: Validación en cliente y servidor + Supabase RLS
11. **Vercel Integration**: Supabase tiene integración nativa con Vercel

---

**Última actualización**: 2025-02-15
**Versión del documento**: 1.0.0
