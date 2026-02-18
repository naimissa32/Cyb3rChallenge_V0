# 🔍 Cómo Ver la Tabla `auth.users` en Supabase

## ❓ Problema

No ves la tabla `auth.users` en el dashboard de Supabase.

## ✅ Solución

La tabla `auth.users` **SÍ existe**, pero está en el esquema `auth`, no en el esquema `public`.

### Opción 1: Ver en Supabase Dashboard (Recomendado)

1. **Ve a tu proyecto en Supabase Dashboard**
2. **Navega a "Table Editor"** (en el menú lateral)
3. **En el selector de esquema** (arriba a la izquierda), selecciona **`auth`** en lugar de `public`
4. **Ahora verás todas las tablas del esquema `auth`**, incluyendo:
   - `users` ← Esta es la tabla que buscas
   - `sessions`
   - `identities`
   - `refresh_tokens`
   - etc.

### Opción 2: Ver con SQL Editor

1. **Ve a "SQL Editor"** en Supabase Dashboard
2. **Ejecuta esta query**:
```sql
SELECT 
  id,
  email,
  created_at,
  email_confirmed_at,
  last_sign_in_at
FROM auth.users
ORDER BY created_at DESC;
```

### Opción 3: Verificar con Prisma Studio

```bash
npx prisma studio
```

Esto abrirá Prisma Studio, pero **NO mostrará `auth.users`** porque no está en nuestro schema de Prisma (es manejada por Supabase Auth).

---

## 📊 Estructura de `auth.users`

La tabla `auth.users` tiene estas columnas principales:

- `id` (UUID) - ID único del usuario
- `email` (varchar) - Email del usuario
- `encrypted_password` (varchar) - Password encriptado
- `email_confirmed_at` (timestamptz) - Fecha de confirmación de email
- `created_at` (timestamptz) - Fecha de creación
- `updated_at` (timestamptz) - Última actualización
- `raw_user_meta_data` (jsonb) - Metadata adicional del usuario
- `raw_app_meta_data` (jsonb) - Metadata de la aplicación

---

## ✅ Verificación

**Estado actual verificado**:
- ✅ Tabla `auth.users` existe en el esquema `auth`
- ✅ **1 usuario registrado** (confirmado)
- ✅ Email: `naimissa32@hotmail.com`
- ✅ Usuario confirmado (`email_confirmed_at` no es null)

---

## 🔐 Nota de Seguridad

**IMPORTANTE**: La tabla `auth.users` está en el esquema `auth` por seguridad:
- ✅ Row Level Security (RLS) habilitado
- ✅ Solo accesible mediante Supabase Auth API
- ✅ No deberías modificar directamente esta tabla
- ✅ Usa `supabase.auth.signUp()`, `supabase.auth.signInWithPassword()`, etc.

---

## 📋 Resumen

**La tabla `auth.users` existe y funciona correctamente**. Solo necesitas cambiar el esquema en el dashboard de Supabase de `public` a `auth` para verla.

**No necesitas ejecutar ningún comando** - la tabla ya está creada y funcionando automáticamente por Supabase Auth.
