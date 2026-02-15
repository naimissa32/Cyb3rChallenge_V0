# Supabase Integration Guide - Cyb3rChallenge

## 🎯 Por qué Supabase para Vercel

### Ventajas Clave

1. **Integración Nativa con Vercel**
   - Variables de entorno automáticas
   - Deployments optimizados
   - Edge Functions compatibles

2. **Todo-en-Uno**
   - PostgreSQL managed
   - Auth incluido
   - Real-time subscriptions
   - Storage para archivos

3. **Compatible con Prisma**
   - Podemos usar Prisma ORM sobre Supabase PostgreSQL
   - Type safety mantenido
   - Migrations funcionan igual

4. **Free Tier Generoso**
   - 500MB database
   - 1GB file storage
   - 2GB bandwidth
   - Perfecto para MVP

---

## 🚀 Setup de Supabase

### Paso 1: Crear Proyecto Supabase

1. Ir a [supabase.com](https://supabase.com)
2. Crear cuenta (si no tienes)
3. Crear nuevo proyecto
4. Anotar:
   - Project URL
   - Anon/Public Key
   - Service Role Key (para server-side)

### Paso 2: Configurar Variables de Entorno

Crear/actualizar `.env.local`:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Database (para Prisma)
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres

# OpenAI (para generación de challenges)
OPENAI_API_KEY=your-openai-key
```

### Paso 3: Instalar Dependencias

```bash
pnpm add @supabase/supabase-js
pnpm add @supabase/ssr  # Para Next.js SSR
pnpm add prisma @prisma/client
```

### Paso 4: Configurar Prisma con Supabase

El `prisma/schema.prisma` ya está creado. Solo necesitamos actualizar la URL:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")  // URL de Supabase
}
```

### Paso 5: Generar Prisma Client

```bash
npx prisma generate
npx prisma migrate dev --name init
```

---

## 📦 Estructura de Archivos

```
lib/
├── supabase/
│   ├── client.ts          # Cliente Supabase (browser)
│   ├── server.ts          # Cliente Supabase (server)
│   └── middleware.ts      # Middleware para Next.js
├── db/
│   └── client.ts          # Prisma Client (ya creado)
└── ...
```

---

## 🔐 Autenticación con Supabase

### Setup

```typescript
// lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

### Uso en Componentes

```typescript
import { createClient } from '@/lib/supabase/client'

const supabase = createClient()
const { data: { user } } = await supabase.auth.getUser()
```

---

## 🔄 Real-time con Supabase

### Game Sessions

```typescript
// Suscribirse a cambios en game_sessions
const channel = supabase
  .channel('game-session')
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'game_sessions',
    filter: `id=eq.${sessionId}`
  }, (payload) => {
    // Handle update
  })
  .subscribe()
```

### Leaderboard Updates

```typescript
// Suscribirse a cambios en responses (para leaderboard)
const channel = supabase
  .channel('leaderboard')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'responses',
    filter: `session_id=eq.${sessionId}`
  }, (payload) => {
    // Update leaderboard
  })
  .subscribe()
```

---

## 🗄️ Prisma + Supabase

### Compatibilidad

- ✅ Prisma funciona perfectamente con Supabase PostgreSQL
- ✅ Migrations funcionan igual
- ✅ Type safety se mantiene
- ✅ Prisma Studio funciona

### Ejemplo de Uso

```typescript
import { prisma } from '@/lib/db/client'

// Prisma queries funcionan igual
const challenge = await prisma.challenge.findUnique({
  where: { id },
  include: { questions: true }
})
```

---

## 🔒 Row Level Security (RLS)

Supabase incluye RLS para seguridad a nivel de base de datos:

```sql
-- Ejemplo: Solo el creador puede ver sus challenges
CREATE POLICY "Users can view own challenges"
ON challenges
FOR SELECT
USING (auth.uid() = creator_id);
```

---

## 📊 Ventajas vs Socket.io

| Característica | Supabase Realtime | Socket.io |
|---------------|-------------------|-----------|
| **Setup** | ✅ Incluido | ⚠️ Servidor requerido |
| **PostgreSQL Changes** | ✅ Automático | ❌ Manual |
| **Vercel Compatible** | ✅ Optimizado | ⚠️ Requiere config |
| **Costo** | ✅ Incluido | ⚠️ Servidor adicional |
| **Código** | ✅ Menos código | ⚠️ Más código |

---

## 🎯 Casos de Uso

### 1. Game Session Updates
- Usar Supabase Realtime para sincronizar estado del juego
- Suscribirse a cambios en `game_sessions` table

### 2. Leaderboard Updates
- Suscribirse a cambios en `responses` table
- Actualizar leaderboard automáticamente

### 3. Player Join/Leave
- Suscribirse a cambios en `players` table
- Notificar a todos los jugadores

### 4. Chat Messages (si implementamos)
- Crear tabla `chat_messages`
- Suscribirse a nuevos mensajes

---

## 🚀 Migración desde Prisma Standalone

### Cambios Necesarios

1. **Actualizar DATABASE_URL** en `.env.local`
2. **Cambiar provider** en `prisma/schema.prisma` de `sqlite` a `postgresql`
3. **Ejecutar migrations** con Prisma
4. **Configurar Supabase client** en `lib/supabase/`
5. **Reemplazar Socket.io** con Supabase Realtime donde sea posible

---

## 📝 Próximos Pasos

1. Crear proyecto en Supabase
2. Obtener connection string
3. Configurar variables de entorno
4. Actualizar Prisma schema
5. Ejecutar migrations
6. Implementar Supabase client
7. Reemplazar Socket.io con Supabase Realtime

---

**Última actualización**: 2025-02-15
