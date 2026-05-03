# Skills Installation

## Regla obligatoria

**Siempre instalar skills directamente en `.claude/skills/`**, nunca como symlinks a `.agents/skills/`.

## Por qué

El CLI `npx skills add` por defecto guarda los archivos en `.agents/skills/` y crea symlinks en `.claude/skills/`. Esto genera dependencias cruzadas y dificulta el control de versiones. Los skills deben vivir en `.claude/skills/` como directorios reales.

## Cómo instalar correctamente

```bash
# 1. Instalar con --yes para evitar prompts interactivos
npx skills add <org>/<repo> --skill <nombre> --yes

# 2. Si el CLI crea un symlink en .claude/skills/, reemplazarlo con el directorio real
skill=<nombre>
rm .claude/skills/$skill
cp -R .agents/skills/$skill .claude/skills/$skill
```

## Verificar instalación

```bash
ls -la .claude/skills/
# Todos deben mostrar drwxr-xr-x (directorio), no lrwxr-xr-x (symlink)
```
