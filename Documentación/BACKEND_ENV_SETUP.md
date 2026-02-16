# Configuración de Variables de Entorno - Backend Setup

Esta guía explica cómo obtener y configurar todas las variables de entorno necesarias para el backend de Cyb3rChallenge.

---

## 📋 Variables Requeridas

### 1. **DATABASE_URL** (Requerido)

**Descripción**: URL de conexión a la base de datos PostgreSQL de Supabase.

**Cómo obtenerla**:
1. Ve a tu proyecto en [Supabase Dashboard](https://app.supabase.com)
2. Navega a `Project Settings` → `Database`
3. En la sección `Connection string`, selecciona `URI`
4. Copia la URI y reemplaza `[YOUR-PASSWORD]` con tu contraseña de base de datos

**Formato (Direct Connection - puede fallar en IPv4)**:
```
postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
```

**Formato (Session Pooler - RECOMENDADO para IPv4)**:
```
postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres
```

**Ejemplo (Direct Connection)**:
```
DATABASE_URL="postgresql://postgres:mySecurePassword123@db.abcdefghijklmnop.supabase.co:5432/postgres"
```

**Ejemplo (Session Pooler - RECOMENDADO)**:
```
DATABASE_URL="postgresql://postgres.abcdefghijklmnop:mySecurePassword123@aws-0-us-east-1.pooler.supabase.com:6543/postgres"
```

**⚠️ IMPORTANTE:** Si tienes error de conexión, usa el **Session Pooler** (puerto 6543) en lugar de la conexión directa (puerto 5432).

---

### 2. **NEXT_PUBLIC_SUPABASE_URL** (Requerido)

**Descripción**: URL pública de tu proyecto Supabase.

**Cómo obtenerla**:
1. Ve a `Project Settings` → `API`
2. Copia el valor de `Project URL`

**Formato**:
```
https://[PROJECT-REF].supabase.co
```

**Ejemplo**:
```
NEXT_PUBLIC_SUPABASE_URL="https://abcdefghijklmnop.supabase.co"
```

---

### 3. **NEXT_PUBLIC_SUPABASE_ANON_KEY** (Requerido)

**Descripción**: Clave pública anónima de Supabase para autenticación.

**Cómo obtenerla**:
1. Ve a `Project Settings` → `API`
2. Copia el valor de `anon` `public` key

**Ejemplo**:
```
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## 🔑 Variables Opcionales

### 4. **OPENAI_API_KEY** (Opcional)

**Descripción**: Clave API de OpenAI para usar GPT-4 en la generación de challenges.

**Cómo obtenerla**:
1. Ve a [OpenAI Platform](https://platform.openai.com)
2. Crea una cuenta o inicia sesión
3. Ve a `API Keys` → `Create new secret key`
4. Copia la clave (solo se muestra una vez)

**Ejemplo**:
```
OPENAI_API_KEY="sk-proj-..."
```

**Nota**: Si no proporcionas esta clave, el sistema usará Anthropic Claude como alternativa.

---

### 5. **ANTHROPIC_API_KEY** (Opcional)

**Descripción**: Clave API de Anthropic para usar Claude en la generación de challenges.

**Cómo obtenerla**:
1. Ve a [Anthropic Console](https://console.anthropic.com)
2. Crea una cuenta o inicia sesión
3. Ve a `API Keys` → `Create Key`
4. Copia la clave

**Ejemplo**:
```
ANTHROPIC_API_KEY="sk-ant-..."
```

**Nota**: Necesitas al menos una de las dos (OpenAI o Anthropic) para que la generación de challenges funcione.

---

### 6. **NVD_API_KEY** (Opcional)

**Descripción**: Clave API del NVD (National Vulnerability Database) para aumentar el límite de rate limit.

**Cómo obtenerla**:
1. Ve a [NVD API Key Request](https://nvd.nist.gov/developers/request-an-api-key)
2. Completa el formulario con tu información
3. Recibirás la clave por email (puede tardar algunos días)

**Beneficios**:
- Sin API key: 5 requests por 30 segundos
- Con API key: 50 requests por 30 segundos

**Ejemplo**:
```
NVD_API_KEY="your-nvd-api-key-here"
```

**Nota**: No es requerida, pero recomendada si planeas generar muchos challenges.

---

## 🚀 Configuración Inicial

### Paso 1: Crear archivo `.env.local`

1. Copia el archivo `.env.example`:
   ```bash
   cp .env.example .env.local
   ```

2. Abre `.env.local` y reemplaza todos los valores `[PLACEHOLDER]` con tus valores reales.

### Paso 2: Verificar configuración

Ejecuta el siguiente comando para verificar que todas las variables están configuradas:

```bash
# Verificar que el archivo existe
ls -la .env.local

# Verificar variables (sin mostrar valores)
cat .env.local | grep -v "^#" | grep "=" | cut -d'=' -f1
```

### Paso 3: Probar conexión a Supabase

```bash
# Si tienes Prisma instalado
npx prisma db pull
```

---

## 🔒 Seguridad

### ⚠️ Importante

- **NUNCA** commitees el archivo `.env.local` al repositorio
- El archivo `.env.local` está en `.gitignore` por defecto
- Solo comparte las variables con miembros del equipo que las necesiten
- Rota las claves API periódicamente

### Variables Públicas vs Privadas

- Variables que empiezan con `NEXT_PUBLIC_` son **públicas** y se exponen al cliente
- Variables sin `NEXT_PUBLIC_` son **privadas** y solo accesibles en el servidor

---

## 📝 Checklist

- [ ] DATABASE_URL configurada
- [ ] NEXT_PUBLIC_SUPABASE_URL configurada
- [ ] NEXT_PUBLIC_SUPABASE_ANON_KEY configurada
- [ ] OPENAI_API_KEY o ANTHROPIC_API_KEY configurada (al menos una)
- [ ] NVD_API_KEY configurada (opcional pero recomendada)
- [ ] Archivo `.env.local` creado y configurado
- [ ] Variables verificadas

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

---

**¡Con esto deberías tener todo configurado para comenzar el desarrollo del backend!**
