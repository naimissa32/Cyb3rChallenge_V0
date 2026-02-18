# 🧪 Guía de Prueba: Autenticación de Usuarios

Esta guía te ayudará a probar que la autenticación funciona correctamente antes de continuar con las siguientes fases.

---

## 📋 Pre-requisitos

### 1. Variables de Entorno Configuradas

Asegúrate de tener estas variables en tu `.env.local`:

```env
# Supabase Auth (REQUERIDO para autenticación)
NEXT_PUBLIC_SUPABASE_URL=https://[PROJECT-REF].supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
# O si usas la clave legacy:
# NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Database (ya deberías tenerla)
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
```

**Cómo obtener las claves de Supabase:**
1. Ve a [Supabase Dashboard](https://app.supabase.com)
2. Selecciona tu proyecto
3. Ve a **Project Settings** → **API**
4. Copia:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (o **anon public** key) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` o `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 2. Verificar Configuración de Supabase Auth

En el Dashboard de Supabase:
1. Ve a **Authentication** → **Settings**
2. Verifica que **Email** esté habilitado como método de autenticación
3. (Opcional) Configura la URL de redirección en **Site URL** si es necesario

---

## 🚀 Pasos para Probar

### Paso 1: Iniciar el Servidor de Desarrollo

```bash
pnpm dev
```

El servidor debería iniciar sin errores. Si ves errores sobre variables de entorno, verifica que `.env.local` esté configurado correctamente.

### Paso 2: Verificar que las Páginas Carguen

1. **Página de Login**: Abre `http://localhost:3000/login`
   - ✅ Deberías ver el formulario de login
   - ✅ No deberías ver errores en la consola

2. **Página de Signup**: Abre `http://localhost:3000/signup`
   - ✅ Deberías ver el formulario de registro
   - ✅ No deberías ver errores en la consola

### Paso 3: Probar Registro de Usuario

1. Ve a `http://localhost:3000/signup`
2. Completa el formulario:
   - **Email**: Usa un email válido (ej: `test@example.com`)
   - **Password**: Mínimo 6 caracteres
   - **Confirm Password**: Debe coincidir con la contraseña
3. Haz clic en **"Create account"**

**Resultados esperados:**
- ✅ Si el registro es exitoso, deberías ser redirigido a `/login` con el mensaje: "Check your email to confirm your account"
- ✅ Deberías recibir un email de confirmación (revisa tu bandeja de entrada o spam)
- ❌ Si hay un error, deberías ver un mensaje de error en rojo

**Problemas comunes:**
- **Error: "Email already registered"** → El email ya existe, intenta con otro
- **Error: "Invalid email"** → Verifica el formato del email
- **Error: "Password too short"** → La contraseña debe tener al menos 6 caracteres

### Paso 4: Confirmar Email (si está habilitado)

1. Revisa tu email (incluyendo spam)
2. Busca el email de Supabase con el asunto "Confirm your signup"
3. Haz clic en el enlace de confirmación

**Resultados esperados:**
- ✅ Deberías ser redirigido a la página principal (`/`)
- ✅ Deberías estar autenticado

**Nota**: Si la confirmación de email está deshabilitada en Supabase, el usuario se autenticará automáticamente después del registro.

### Paso 5: Probar Login

1. Ve a `http://localhost:3000/login`
2. Completa el formulario:
   - **Email**: El email que usaste para registrarte
   - **Password**: La contraseña que configuraste
3. Haz clic en **"Sign in"**

**Resultados esperados:**
- ✅ Si las credenciales son correctas, deberías ser redirigido a `/`
- ✅ Deberías estar autenticado
- ❌ Si hay un error, deberías ver un mensaje de error en rojo

**Problemas comunes:**
- **Error: "Invalid login credentials"** → Verifica email y contraseña
- **Error: "Email not confirmed"** → Confirma tu email primero (Paso 4)

### Paso 6: Verificar Protección de Rutas

1. **Sin autenticación**: Intenta acceder a una ruta protegida (ej: `/create-challenge`)
   - ✅ Deberías ser redirigido a `/login`

2. **Con autenticación**: Después de hacer login, intenta acceder a la misma ruta
   - ✅ Deberías poder acceder sin ser redirigido

### Paso 7: Probar API Endpoints Protegidos

#### 7.1. Probar POST /api/challenges (requiere autenticación)

```bash
# Sin autenticación (debería fallar)
curl -X POST http://localhost:3000/api/challenges \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","scenario":"Test scenario","questions":[]}'

# Resultado esperado: 401 Unauthorized
```

#### 7.2. Probar POST /api/conversation (autenticación opcional)

```bash
# Debería funcionar sin autenticación (pero sin userId)
curl -X POST http://localhost:3000/api/conversation \
  -H "Content-Type: application/json" \
  -d '{"message":"Hello"}'

# Resultado esperado: 200 OK con sessionId
```

### Paso 8: Probar Sign Out

1. Mientras estás autenticado, haz una petición POST a `/auth/signout`:

```bash
curl -X POST http://localhost:3000/auth/signout \
  -H "Cookie: [cookies de tu sesión]"
```

**Resultados esperados:**
- ✅ Deberías ser redirigido a `/login`
- ✅ La sesión debería estar cerrada

---

## 🔍 Verificación Técnica

### Verificar que el Middleware Funciona

1. Abre las **DevTools** del navegador (F12)
2. Ve a la pestaña **Network**
3. Navega a una página protegida sin estar autenticado
4. Verifica que:
   - ✅ Hay una redirección 307/302 a `/login`
   - ✅ Las cookies de Supabase se están estableciendo

### Verificar Cookies de Sesión

1. Abre las **DevTools** → **Application** → **Cookies**
2. Después de hacer login, deberías ver cookies como:
   - `sb-[project-ref]-auth-token`
   - O similar según la configuración de Supabase

### Verificar en la Base de Datos

1. Ve a Supabase Dashboard → **Table Editor**
2. Busca la tabla `auth.users`
3. Después de registrarte, deberías ver tu usuario en esta tabla

---

## 🐛 Troubleshooting

### Error: "NEXT_PUBLIC_SUPABASE_URL is not set"

**Solución**: 
1. Verifica que `.env.local` existe en la raíz del proyecto
2. Verifica que las variables empiezan con `NEXT_PUBLIC_`
3. Reinicia el servidor de desarrollo (`pnpm dev`)

### Error: "Invalid API key"

**Solución**:
1. Verifica que copiaste la clave completa (sin espacios)
2. Verifica que estás usando la clave correcta (publishable/anon, no service_role)
3. Regenera la clave en Supabase si es necesario

### Error: "Email already registered" pero no puedes hacer login

**Solución**:
1. Verifica que confirmaste tu email
2. Intenta resetear tu contraseña desde `/login`
3. O elimina el usuario desde Supabase Dashboard → Authentication → Users

### El middleware redirige todo a /login

**Solución**:
1. Verifica que las rutas públicas están en `lib/supabase/middleware.ts`
2. Verifica que `/` está en la lista de rutas públicas
3. Verifica que las cookies se están estableciendo correctamente

### No recibes el email de confirmación

**Solución**:
1. Revisa la carpeta de spam
2. Verifica la configuración de email en Supabase Dashboard → Authentication → Settings
3. Si estás en desarrollo, puedes deshabilitar la confirmación de email temporalmente

---

## ✅ Checklist de Prueba

- [ ] Variables de entorno configuradas correctamente
- [ ] Servidor inicia sin errores
- [ ] Página `/login` carga correctamente
- [ ] Página `/signup` carga correctamente
- [ ] Puedo registrar un nuevo usuario
- [ ] Recibo el email de confirmación (si está habilitado)
- [ ] Puedo confirmar mi email
- [ ] Puedo hacer login con mis credenciales
- [ ] Las rutas protegidas redirigen a `/login` sin autenticación
- [ ] Puedo acceder a rutas protegidas después de autenticarme
- [ ] Los endpoints de API requieren autenticación cuando corresponde
- [ ] Puedo cerrar sesión correctamente
- [ ] Las cookies de sesión se establecen correctamente

---

## 📝 Notas Importantes

1. **Confirmación de Email**: Por defecto, Supabase requiere confirmación de email. Puedes deshabilitarla en desarrollo desde el Dashboard.

2. **Rutas Públicas**: Las siguientes rutas son públicas (no requieren autenticación):
   - `/` (home)
   - `/login`
   - `/signup`
   - `/auth/*` (callbacks de autenticación)
   - `/api/*` (manejadas individualmente)

3. **Variables de Entorno**: Las variables `NEXT_PUBLIC_*` son públicas y se exponen al cliente. No incluyas información sensible.

4. **Desarrollo vs Producción**: En producción, asegúrate de:
   - Configurar las variables de entorno en Vercel
   - Configurar las URLs de redirección en Supabase
   - Habilitar la confirmación de email

---

## 🎯 Siguiente Paso

Una vez que hayas verificado que la autenticación funciona correctamente, podemos continuar con la siguiente fase del MVP.

Si encuentras algún problema, revisa la sección de Troubleshooting o los logs del servidor para más detalles.
