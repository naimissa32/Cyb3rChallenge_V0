# Instalar pnpm y Arreglar Vercel Build

## 🔧 Opción 1: Instalar pnpm con npm (Recomendado)

Ejecuta en tu terminal:

```bash
# Instalar pnpm globalmente (puede requerir sudo)
npm install -g pnpm

# O si tienes problemas de permisos, usa npx (no requiere instalación global)
npx pnpm install
```

## 🔧 Opción 2: Usar npx pnpm (Sin instalación)

```bash
# Usar pnpm sin instalarlo globalmente
npx pnpm install
```

## 🔧 Opción 3: Usar corepack (Node.js 16.10+)

Si tienes Node.js 16.10 o superior:

```bash
# Habilitar corepack
corepack enable

# Preparar pnpm
corepack prepare pnpm@latest --activate

# Luego usar pnpm normalmente
pnpm install
```

## ✅ Después de Instalar pnpm

Una vez que tengas pnpm funcionando:

```bash
# 1. Actualizar el lockfile
pnpm install

# 2. Verificar cambios
git status
# Deberías ver: modified: pnpm-lock.yaml

# 3. Agregar y commitear
git add pnpm-lock.yaml
git commit -m "fix: update pnpm-lock.yaml to match package.json (next ^16.1.6)"

# 4. Push a GitHub
git push origin main
```

## 🔍 Verificar Instalación

```bash
# Verificar que pnpm está instalado
pnpm --version

# Debería mostrar algo como: 9.x.x o 10.x.x
```

---

## ⚠️ Si Ninguna Opción Funciona

Puedes usar `npm` temporalmente, pero esto creará un `package-lock.json`:

```bash
npm install
git add package-lock.json
git commit -m "fix: update lockfiles"
git push origin main
```

**Nota**: El proyecto usa pnpm, así que es mejor usar una de las opciones de arriba.

---

## 📋 Resumen Rápido

1. **Instalar pnpm**: `npm install -g pnpm` o `npx pnpm install`
2. **Actualizar lockfile**: `pnpm install`
3. **Commitear**: `git add pnpm-lock.yaml && git commit -m "fix: update pnpm-lock.yaml"`
4. **Push**: `git push origin main`

Después de esto, Vercel debería poder hacer el build correctamente.
