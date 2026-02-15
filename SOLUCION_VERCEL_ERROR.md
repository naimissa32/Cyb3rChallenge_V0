# Solución al Error de Vercel Build

## 🔴 Error Actual

```
ERR_PNPM_OUTDATED_LOCKFILE
specifiers in the lockfile don't match specifiers in package.json:
* 1 dependencies are mismatched:
  - next (lockfile: 16.0.10, manifest: ^16.1.6)
```

## ✅ Solución Rápida

### Opción 1: Actualizar lockfile (Recomendado)

Ejecuta estos comandos **localmente** (no en el sandbox):

```bash
# 1. Asegúrate de estar en main y tener los últimos cambios
git checkout main
git pull origin main

# 2. Actualiza el lockfile para que coincida con package.json
pnpm install

# 3. Verifica que pnpm-lock.yaml se actualizó
git status
# Deberías ver: modified: pnpm-lock.yaml

# 4. Agrega y commitea el lockfile actualizado
git add pnpm-lock.yaml
git commit -m "fix: update pnpm-lock.yaml to match package.json (next ^16.1.6)"

# 5. Push a GitHub
git push origin main
```

### Opción 2: Si no tienes pnpm instalado

```bash
# Instalar pnpm globalmente
npm install -g pnpm

# Luego seguir con Opción 1
```

### Opción 3: Usar npm temporalmente (no recomendado)

Si no puedes instalar pnpm, puedes usar npm pero esto creará un `package-lock.json`:

```bash
npm install
git add package-lock.json pnpm-lock.yaml
git commit -m "fix: update lockfiles"
git push origin main
```

**Nota**: El proyecto usa pnpm, así que es mejor usar la Opción 1 o 2.

---

## 📋 Verificación

Después del push:

1. ✅ Vercel debería poder hacer el build
2. ✅ El error de `ERR_PNPM_OUTDATED_LOCKFILE` debería desaparecer
3. ✅ El deployment debería completarse exitosamente

---

## 🔍 ¿Por qué pasó esto?

El `package.json` tiene `"next": "^16.1.6"` pero el `pnpm-lock.yaml` tiene `next@16.0.10`. Esto puede pasar cuando:
- Se actualiza `package.json` manualmente sin ejecutar `pnpm install`
- Se mergean cambios de diferentes branches con diferentes versiones
- El lockfile no se actualiza después de cambios en dependencias

---

## 💡 Prevención Futura

Siempre ejecuta `pnpm install` después de:
- Actualizar `package.json`
- Mergear branches con cambios en dependencias
- Agregar nuevas dependencias

Esto mantendrá el lockfile sincronizado.
