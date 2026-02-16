# Configuración de Variables de Entorno en Vercel

Este documento explica cómo configurar las variables de entorno necesarias en Vercel para que la aplicación funcione correctamente.

## 🔑 Variables Requeridas

### 1. DATABASE_URL (CRÍTICA)

**Descripción**: URL de conexión a la base de datos PostgreSQL de Supabase.

**Cómo configurarla en Vercel:**

#### Opción A: Desde el Dashboard de Vercel (Recomendado)

1. Ve a tu proyecto en [Vercel Dashboard](https://vercel.com/dashboard)
2. Selecciona el proyecto `cyb3rchallenge`
3. Ve a **Settings** → **Environment Variables**
4. Haz clic en **Add New**
5. Configura:
   - **Name**: `DATABASE_URL`
   - **Value**: Tu connection string de Supabase (ver formato abajo)
   - **Environment**: Selecciona todas las opciones (Production, Preview, Development)
6. Haz clic en **Save**

#### Opción B: Desde la CLI de Vercel

```bash
# Instalar Vercel CLI si no lo tienes
npm i -g vercel

# Login a Vercel
vercel login

# Agregar variable de entorno
vercel env add DATABASE_URL

# Cuando te pida el valor, pega tu connection string
# Selecciona todos los ambientes (Production, Preview, Development)
```

**Formato de DATABASE_URL (Session Pooler - RECOMENDADO)**:
```
postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres
```

**Ejemplo**:
```
postgresql://postgres.abcdefghijklmnop:mySecurePassword123@aws-0-us-east-1.pooler.supabase.com:6543/postgres
```

**⚠️ IMPORTANTE**: 
- Usa el **Session Pooler** (puerto 6543) en lugar de la conexión directa (puerto 5432)
- Reemplaza `[PROJECT-REF]` con tu Project Reference de Supabase
- Reemplaza `[PASSWORD]` con tu contraseña de base de datos
- Reemplaza `[REGION]` con tu región (ej: `us-east-1`)

### 2. ANTHROPIC_API_KEY (Opcional pero recomendado)

**Descripción**: API key de Anthropic para generar challenges con Claude.

**Cómo obtenerla**:
1. Ve a [Anthropic Console](https://console.anthropic.com/)
2. Ve a **API Keys**
3. Crea una nueva API key o copia una existente

**Cómo configurarla en Vercel**:
- Sigue los mismos pasos que para `DATABASE_URL`
- Name: `ANTHROPIC_API_KEY`
- Value: Tu API key de Anthropic
- Environment: Todas (Production, Preview, Development)

### 3. ANTHROPIC_API_KEY_2 (Opcional - Fallback)

**Descripción**: API key secundaria de Anthropic (usada como fallback).

**Cómo configurarla**:
- Mismo proceso que `ANTHROPIC_API_KEY`
- Name: `ANTHROPIC_API_KEY_2`

### 4. OPENAI_API_KEY (Opcional - Fallback)

**Descripción**: API key de OpenAI para generar challenges con GPT-4o.

**Cómo obtenerla**:
1. Ve a [OpenAI Platform](https://platform.openai.com/)
2. Ve a **API Keys**
3. Crea una nueva API key

**Cómo configurarla en Vercel**:
- Name: `OPENAI_API_KEY`
- Value: Tu API key de OpenAI
- Environment: Todas

## 📋 Checklist de Configuración

- [ ] `DATABASE_URL` configurada en Vercel (todas las opciones)
- [ ] `ANTHROPIC_API_KEY` configurada (opcional pero recomendado)
- [ ] `ANTHROPIC_API_KEY_2` configurada (opcional)
- [ ] `OPENAI_API_KEY` configurada (opcional)

## 🔄 Después de Configurar

1. **Redeploy el proyecto**:
   - Ve a **Deployments** en Vercel
   - Haz clic en el deployment más reciente
   - Haz clic en **Redeploy** (o espera al próximo push)

2. **Verifica que funciona**:
   - El build debería completarse exitosamente
   - Las rutas API deberían funcionar correctamente

## ⚠️ Notas Importantes

1. **Variables de Entorno en Build vs Runtime**:
   - `DATABASE_URL` NO es necesaria durante el build (el código ahora es lazy)
   - `DATABASE_URL` SÍ es necesaria en runtime cuando se ejecutan las API routes

2. **Seguridad**:
   - Nunca commitees variables de entorno en el código
   - Usa Vercel Environment Variables para producción
   - Marca variables sensibles como "Sensitive" en Vercel

3. **Ambientes**:
   - Configura las variables para **Production**, **Preview** y **Development**
   - Esto asegura que funcionen en todos los ambientes

## 🐛 Troubleshooting

### Error: "DATABASE_URL environment variable is not set"

**Causa**: La variable no está configurada en Vercel o no está disponible en el ambiente correcto.

**Solución**:
1. Verifica que `DATABASE_URL` esté configurada en Vercel
2. Verifica que esté habilitada para el ambiente correcto (Production/Preview/Development)
3. Redeploy el proyecto después de agregar la variable

### Error: "Connection refused" o "Connection timeout"

**Causa**: La URL de conexión puede estar incorrecta o usar el puerto directo.

**Solución**:
1. Usa el **Session Pooler** (puerto 6543) en lugar de la conexión directa
2. Verifica que la contraseña sea correcta
3. Verifica que el Project Reference sea correcto

## 📚 Referencias

- [Vercel Environment Variables Documentation](https://vercel.com/docs/environment-variables)
- [Supabase Connection Strings](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Anthropic API Keys](https://console.anthropic.com/)
