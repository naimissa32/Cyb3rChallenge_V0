# 🔑 Resumen de API Keys y Variables de Entorno

Este documento resume todas las API keys y variables de entorno necesarias para que el proyecto Cyb3rChallenge funcione correctamente.

---

## 📋 Variables Requeridas (Obligatorias)

> **💡 Nota Importante**: Si solo estás usando Prisma en el backend (sin frontend/Realtime), solo necesitas `DATABASE_URL`. Las variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` son necesarias cuando implementes autenticación o Realtime desde el frontend.

### 1. **DATABASE_URL** ⚠️ REQUERIDO

**Descripción**: URL de conexión a la base de datos PostgreSQL de Supabase.

**Cómo obtenerla**:
1. Ve a tu proyecto en [Supabase Dashboard](https://app.supabase.com)
2. Navega a `Project Settings` → `Database`
3. En la sección `Connection string`, selecciona `URI`
4. Copia la URI y reemplaza `[YOUR-PASSWORD]` con tu contraseña de base de datos

**Formato (Session Pooler - RECOMENDADO)**:
```env
DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres"
```

**Ejemplo**:
```env
DATABASE_URL="postgresql://postgres.abcdefghijklmnop:mySecurePassword123@aws-0-us-east-1.pooler.supabase.com:6543/postgres"
```

**⚠️ IMPORTANTE**: Si tienes problemas de conexión, usa el **Session Pooler** (puerto 6543) en lugar de la conexión directa (puerto 5432).

---

### 2. **NEXT_PUBLIC_SUPABASE_URL** 🟡 OPCIONAL (pero necesaria para frontend/Realtime)

**Descripción**: URL pública de tu proyecto Supabase (para autenticación y Realtime desde el frontend).

**⚠️ IMPORTANTE**: Esta variable NO es necesaria si solo usas Prisma en el backend. Es necesaria cuando:
- Implementes autenticación con Supabase Auth en el frontend
- Implementes Supabase Realtime para game sessions (actualizaciones en tiempo real)
- Uses el cliente de Supabase en componentes React/Next.js

**Cómo obtenerla**:
1. Ve a `Project Settings` → `API`
2. Copia el valor de `Project URL`

**Formato**:
```env
NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT-REF].supabase.co"
```

**Ejemplo**:
```env
NEXT_PUBLIC_SUPABASE_URL="https://abcdefghijklmnop.supabase.co"
```

**Nota**: Si solo usas `DATABASE_URL` con Prisma en el backend, puedes omitir esta variable por ahora.

---

### 3. **NEXT_PUBLIC_SUPABASE_ANON_KEY** 🟡 OPCIONAL (pero necesaria para frontend/Realtime)

**Descripción**: Clave pública anónima de Supabase para autenticación y acceso a la API desde el frontend.

**⚠️ IMPORTANTE**: Esta variable NO es necesaria si solo usas Prisma en el backend. Es necesaria cuando:
- Implementes autenticación con Supabase Auth en el frontend
- Implementes Supabase Realtime para game sessions
- Uses el cliente de Supabase en componentes React/Next.js

**Cómo obtenerla**:
1. Ve a `Project Settings` → `API`
2. Copia el valor de `anon` `public` key

**Formato**:
```env
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Ejemplo**:
```env
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFiY2RlZmdoaWprbG1ub3AiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTYzODk2NzI5MCwiZXhwIjoxOTU0NTQzMjkwfQ..."
```

**Nota**: Si solo usas `DATABASE_URL` con Prisma en el backend, puedes omitir esta variable por ahora.

---

## 🔑 Variables Opcionales (pero Recomendadas)

### 4. **OPENAI_API_KEY** 🔵 OPCIONAL (pero necesario para generación)

**Descripción**: Clave API de OpenAI para usar GPT-4 en la generación de challenges.

**Cómo obtenerla**:
1. Ve a [OpenAI Platform](https://platform.openai.com)
2. Crea una cuenta o inicia sesión
3. Ve a `API Keys` → `Create new secret key`
4. Copia la clave (solo se muestra una vez)

**Formato**:
```env
OPENAI_API_KEY="sk-proj-..."
```

**Ejemplo**:
```env
OPENAI_API_KEY="sk-proj-abc123xyz456..."
```

**Nota**: 
- Si no proporcionas esta clave, el sistema usará Anthropic Claude como alternativa
- **Necesitas al menos una** (OpenAI o Anthropic) para que la generación de challenges funcione

---

### 5. **ANTHROPIC_API_KEY** 🟣 OPCIONAL (pero necesario para generación)

**Descripción**: Clave API de Anthropic para usar Claude en la generación de challenges.

**Cómo obtenerla**:
1. Ve a [Anthropic Console](https://console.anthropic.com)
2. Crea una cuenta o inicia sesión
3. Ve a `API Keys` → `Create Key`
4. Copia la clave

**Formato**:
```env
ANTHROPIC_API_KEY="sk-ant-..."
```

**Ejemplo**:
```env
ANTHROPIC_API_KEY="sk-ant-api03-abc123xyz456..."
```

**Nota**: 
- **Necesitas al menos una** (OpenAI o Anthropic) para que la generación de challenges funcione
- El sistema prefiere Anthropic si ambas están disponibles (modo `'auto'`)

---

### 6. **NVD_API_KEY** 🟡 OPCIONAL (pero recomendada)

**Descripción**: Clave API del NVD (National Vulnerability Database) para aumentar el límite de rate limit en búsquedas de CVEs.

**Cómo obtenerla**:
1. Ve a [NVD API Key Request](https://nvd.nist.gov/developers/request-an-api-key)
2. Completa el formulario con tu información
3. Recibirás la clave por email (puede tardar algunos días)

**Formato**:
```env
NVD_API_KEY="your-nvd-api-key-here"
```

**Ejemplo**:
```env
NVD_API_KEY="abc123def456ghi789..."
```

**Beneficios**:
- **Sin API key**: 5 requests por 30 segundos
- **Con API key**: 50 requests por 30 segundos (10x más)

**Nota**: No es requerida, pero **altamente recomendada** si planeas generar muchos challenges o hacer búsquedas frecuentes de vulnerabilidades.

---

## 📝 Archivo `.env.local` Completo

Crea un archivo `.env.local` en la raíz del proyecto con el siguiente contenido:

```env
# ============================================
# BASE DE DATOS (Supabase) - REQUERIDO
# ============================================
DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres"

# Solo necesarias si implementas frontend/Realtime (comentadas por defecto)
# NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT-REF].supabase.co"
# NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# ============================================
# LLM APIs - AL MENOS UNA REQUERIDA
# ============================================
# Opción 1: OpenAI (GPT-4)
OPENAI_API_KEY="sk-proj-..."

# Opción 2: Anthropic (Claude) - RECOMENDADO
ANTHROPIC_API_KEY="sk-ant-..."

# ============================================
# RESEARCH APIs - OPCIONAL PERO RECOMENDADO
# ============================================
# NVD API Key (para aumentar rate limit de búsquedas de CVEs)
NVD_API_KEY="your-nvd-api-key-here"

# ============================================
# ENTORNO
# ============================================
NODE_ENV="development"
```

---

## ✅ Checklist de Configuración

Antes de ejecutar el proyecto, verifica que tienes:

- [ ] **DATABASE_URL** configurada (de Supabase) ⚠️ REQUERIDA
- [ ] **NEXT_PUBLIC_SUPABASE_URL** configurada (solo si usas frontend/Realtime)
- [ ] **NEXT_PUBLIC_SUPABASE_ANON_KEY** configurada (solo si usas frontend/Realtime)
- [ ] **OPENAI_API_KEY** o **ANTHROPIC_API_KEY** configurada (al menos una)
- [ ] **NVD_API_KEY** configurada (opcional pero recomendada)
- [ ] Archivo `.env.local` creado en la raíz del proyecto
- [ ] Todas las variables tienen valores reales (no placeholders)

---

## 🔒 Seguridad

### ⚠️ Importante

- **NUNCA** commitees el archivo `.env.local` al repositorio
- El archivo `.env.local` está en `.gitignore` por defecto
- Solo comparte las variables con miembros del equipo que las necesiten
- Rota las claves API periódicamente
- Variables que empiezan con `NEXT_PUBLIC_` son **públicas** y se exponen al cliente
- Variables sin `NEXT_PUBLIC_` son **privadas** y solo accesibles en el servidor

---

## 🆘 Troubleshooting

### Error: "DATABASE_URL is not set"
**Solución**: Asegúrate de que el archivo `.env.local` existe y contiene `DATABASE_URL`.

### Error: "Invalid Supabase URL"
**Solución**: Verifica que `NEXT_PUBLIC_SUPABASE_URL` tenga el formato correcto (debe empezar con `https://`).

### Error: "API key is invalid"
**Solución**: 
- Verifica que copiaste la clave completa
- Asegúrate de no tener espacios extra
- Regenera la clave si es necesario

### Error: "No LLM provider configured"
**Solución**: Asegúrate de tener al menos una de estas variables configuradas: `OPENAI_API_KEY` o `ANTHROPIC_API_KEY`.

---

## 📊 Resumen por Prioridad

| Variable | Prioridad | Estado | Uso |
|----------|-----------|--------|-----|
| `DATABASE_URL` | 🔴 **CRÍTICA** | Requerida | Conexión a base de datos (Prisma) |
| `NEXT_PUBLIC_SUPABASE_URL` | 🟡 **MEDIA** | Opcional | Frontend Auth y Realtime |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 🟡 **MEDIA** | Opcional | Frontend Auth y API access |
| `OPENAI_API_KEY` o `ANTHROPIC_API_KEY` | 🟠 **ALTA** | Al menos una requerida | Generación de challenges |
| `NVD_API_KEY` | 🟡 **MEDIA** | Opcional | Rate limit en búsquedas de CVEs |

---

**¡Con esto deberías tener todo configurado para que el proyecto funcione correctamente!** 🚀
