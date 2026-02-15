# Fix Vercel Build Error

## Problema

El error indica que `pnpm-lock.yaml` está desactualizado con respecto a `package.json`:

```
specifiers in the lockfile don't match specifiers in package.json:
* 1 dependencies are mismatched:
  - next (lockfile: 16.0.10, manifest: ^16.1.6)
```

## Solución

Ejecuta estos comandos localmente para actualizar el lockfile:

```bash
# 1. Asegúrate de estar en la rama main
git checkout main

# 2. Actualiza el lockfile para que coincida con package.json
pnpm install

# 3. Verifica que el lockfile se actualizó
git status

# 4. Agrega el lockfile actualizado
git add pnpm-lock.yaml

# 5. Commit y push
git commit -m "fix: update pnpm-lock.yaml to match package.json dependencies"
git push origin main
```

## Alternativa: Si no tienes pnpm instalado

Si no tienes `pnpm` instalado, puedes usar `npm`:

```bash
# Instalar pnpm globalmente
npm install -g pnpm

# O usar npm directamente (aunque no es ideal)
npm install
# Esto creará package-lock.json, pero el proyecto usa pnpm
```

## Verificación

Después de hacer push, Vercel debería poder hacer el build correctamente. El lockfile actualizado debería resolver el conflicto de versiones.

---

**Nota**: Asegúrate de que `pnpm-lock.yaml` esté en el repositorio (no en `.gitignore`).
