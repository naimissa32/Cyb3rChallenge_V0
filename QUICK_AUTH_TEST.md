# 🚀 Prueba Rápida de Autenticación

## ⚡ Inicio Rápido

### 1. Configurar Variables de Entorno

Crea o actualiza `.env.local` en la raíz del proyecto:

```env
# Supabase Auth (REQUERIDO)
NEXT_PUBLIC_SUPABASE_URL=https://[TU-PROJECT-REF].supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
# O usa la clave legacy:
# NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Database (ya deberías tenerla)
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
```

**Obtener las claves:**
1. Ve a [Supabase Dashboard](https://app.supabase.com)
2. Tu proyecto → **Settings** → **API**
3. Copia **Project URL** y **Publishable key** (o **anon public**)

### 2. Iniciar el Servidor

```bash
pnpm dev
```

### 3. Probar el Flujo Completo

1. **Registro**: Ve a `http://localhost:3000/signup`
   - Completa el formulario
   - Haz clic en "Create account"
   - ✅ Deberías ser redirigido a `/login` con mensaje de confirmación

2. **Confirmar Email** (si está habilitado):
   - Revisa tu email
   - Haz clic en el enlace de confirmación
   - ✅ Deberías ser redirigido a `/`

3. **Login**: Ve a `http://localhost:3000/login`
   - Ingresa tus credenciales
   - Haz clic en "Sign in"
   - ✅ Deberías ser redirigido a `/` y estar autenticado

4. **Verificar Protección**:
   - Cierra sesión o abre en modo incógnito
   - Intenta acceder a `/create-challenge`
   - ✅ Deberías ser redirigido a `/login`

### 4. Verificar en la Consola

Abre las DevTools (F12) y verifica:
- ✅ No hay errores en la consola
- ✅ Las cookies de Supabase se establecen después del login
- ✅ Las redirecciones funcionan correctamente

---

## 🔍 Verificación Técnica

### Verificar que el Middleware Funciona

El middleware debería:
- ✅ Refrescar la sesión automáticamente
- ✅ Redirigir rutas protegidas a `/login` si no estás autenticado
- ✅ Permitir acceso a rutas públicas (`/`, `/login`, `/signup`)

### Verificar Endpoints de API

```bash
# Debería fallar sin autenticación (401)
curl -X POST http://localhost:3000/api/challenges \
  -H "Content-Type: application/json" \
  -d '{"title":"Test"}'

# Debería funcionar (crea sesión sin userId)
curl -X POST http://localhost:3000/api/conversation \
  -H "Content-Type: application/json" \
  -d '{"message":"Hello"}'
```

---

## ❌ Problemas Comunes

### "NEXT_PUBLIC_SUPABASE_URL is not set"
→ Verifica que `.env.local` existe y tiene las variables correctas

### "Invalid API key"
→ Verifica que copiaste la clave completa sin espacios

### "Email already registered"
→ El email ya existe, usa otro o elimínalo desde Supabase Dashboard

### Todo redirige a /login
→ Verifica que las cookies se están estableciendo (DevTools → Application → Cookies)

---

## ✅ Checklist

- [ ] Variables de entorno configuradas
- [ ] Servidor inicia sin errores
- [ ] Puedo registrarme
- [ ] Puedo hacer login
- [ ] Las rutas protegidas funcionan
- [ ] Los endpoints de API requieren autenticación

---

**Si todo funciona correctamente, podemos continuar con la siguiente fase! 🎉**
