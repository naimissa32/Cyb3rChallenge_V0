# Estructura de configuración sugerida por Cursor

Resumen según la [documentación oficial de Cursor](https://cursor.com/docs/context/rules) y [Agent Skills](https://cursor.com/docs/context/skills).

---

## Lo que Cursor documenta oficialmente

### 1. **Rules** (reglas del proyecto)

- **Ubicación**: `.cursor/rules/`
- **Formato**: archivos `.md` o `.mdc` (Markdown con opcional frontmatter YAML)
- **Control de aplicación** (en frontmatter):
  - `description`: para que el agente decida cuándo aplicarla
  - `globs`: aplicar solo a archivos que coincidan (ej. `**/*.tsx`)
  - `alwaysApply`: si es `true`, se aplica en cada chat

**Estructura típica:**

```
.cursor/rules/
  mi-regla.mdc          # Con frontmatter (description, globs)
  otra-regla.md         # Markdown simple
  frontend/             # Subcarpetas permitidas
    components.md
```

**Tipos de regla:**

| Tipo                    | Comportamiento                                      |
|-------------------------|-----------------------------------------------------|
| Always Apply            | Se aplica en cada sesión de chat                    |
| Apply Intelligently     | El agente la aplica si la considera relevante       |
| Apply to Specific Files | Se aplica cuando el archivo coincide con `globs`    |
| Apply Manually          | Solo cuando la invocás con `@nombre-regla` en chat |

---

### 2. **Skills** (habilidades del agente)

- **Ubicación**: `.cursor/skills/` (proyecto) o `~/.cursor/skills/` (usuario)
- **Formato**: cada skill es una **carpeta** con un archivo **`SKILL.md`** obligatorio
- **Frontmatter en SKILL.md** (obligatorio: `name`, `description`):
  - `name`: identificador (minúsculas, guiones)
  - `description`: qué hace y cuándo usarla
  - Opcional: `license`, `compatibility`, `disable-model-invocation`

**Estructura oficial:**

```
.cursor/skills/
  nombre-skill/
    SKILL.md           # Obligatorio
    scripts/           # Opcional: scripts ejecutables
    references/        # Opcional: documentación extra
    assets/            # Opcional: plantillas, datos
```

Cursor descubre las skills al iniciar y el agente las usa cuando son relevantes. También se pueden invocar con `/nombre-skill` en el chat.

---

### 3. **AGENTS.md**

- **Ubicación**: raíz del proyecto (o en subdirectorios)
- **Formato**: Markdown **sin** frontmatter
- **Uso**: instrucciones simples para el agente (estilo, arquitectura, convenciones)
- **Prioridad**: por debajo de Project Rules y User Rules

Ejemplo mínimo:

```markdown
# Instrucciones del proyecto
- Usar TypeScript en archivos nuevos
- Componentes React funcionales
```

---

### 4. **Legacy (en desuso)**

- **`.cursorrules`** en la raíz: aún soportado pero deprecado; Cursor recomienda migrar a `.cursor/rules` o a `AGENTS.md`.

---

## Resumen: solo lo oficial

| Elemento     | Ubicación        | Qué es                              |
|-------------|------------------|-------------------------------------|
| **Rules**   | `.cursor/rules/`| Instrucciones por regla (.md/.mdc)  |
| **Skills**  | `.cursor/skills/`| Habilidades en carpeta + SKILL.md  |
| **AGENTS.md** | raíz del proyecto | Instrucciones en markdown simple   |

Cursor **no** documenta de forma oficial una carpeta `.cursor/agents/` con `prompt.md`, `skills.md`, `tools.md`, `examples.md`, `dependencies.md`. Eso es una **extensión de tu proyecto** (o de una plantilla/feature de agentes que use Cursor por detrás).

---

## Cómo se compara con tu proyecto Cyb3rChallenge

Tu repo tiene **todo lo oficial** y además **estructura extra** para orquestar agentes:

```
Cyb3rChallenge/
├── AGENTS.md                    # ✅ Oficial: instrucciones del proyecto
├── .cursor/
│   ├── rules/                   # ✅ Oficial: reglas por agente/contexto
│   │   ├── project-manager.md
│   │   ├── backend-architect.md
│   │   └── ...
│   ├── skills/                  # ✅ Oficial: cada skill = carpeta + SKILL.md
│   │   ├── code-review/
│   │   │   └── SKILL.md
│   │   ├── challenge-generation/
│   │   └── ...
│   ├── agents/                  # ⚠️ Extensión (no en docs públicos)
│   │   └── <nombre-agente>/
│   │       ├── prompt.md        # Rol e instrucciones
│   │       ├── skills.md        # Skills que usa
│   │       ├── tools.md         # Herramientas/recursos
│   │       ├── examples.md      # Ejemplos de invocación
│   │       └── dependencies.md  # Con qué agentes se coordina
│   ├── shared/                  # ⚠️ Convención del proyecto
│   │   ├── skills-registry.md
│   │   ├── invocation-templates.md
│   │   └── ...
│   └── plans/                   # ⚠️ Convención del proyecto
│       └── *.plan.md
```

- **Oficial**: `.cursor/rules/`, `.cursor/skills/`, `AGENTS.md`.
- **Extensión útil**: `.cursor/agents/` (prompt, skills, tools, examples, dependencies) y `.cursor/shared/`, `.cursor/plans/` para orquestación y planes.

Si querés ceñirte **solo** a lo que Cursor documenta, lo mínimo es: **rules** + **skills** + **AGENTS.md**. El resto puede quedarse como convención interna del equipo para agentes y project-manager.

---

## ✅ Alineación de este proyecto con Cursor

| Elemento | Estado | Notas |
|----------|--------|--------|
| **`.cursor/rules/`** | ✅ Alineado | Cada regla tiene frontmatter YAML con `description` y `alwaysApply: false` (Apply Intelligently). Cursor usa `description` para decidir cuándo aplicar la regla. |
| **`.cursor/skills/`** | ✅ Alineado | Cada skill es carpeta + `SKILL.md` con `name` y `description` en frontmatter. Descubrimiento automático y `/skill-name` en chat. |
| **`AGENTS.md`** | ✅ Alineado | En raíz, markdown sin frontmatter; referencia a Rules, Skills, Documentación y `.cursor/ESTRUCTURA_CURSOR.md`. Lista los 16 agentes (0–15) y paths correctos. |
| **`.cursor/agents/`** | ⚠️ Extensión | No es parte de la doc oficial de Cursor; se mantiene como convención del proyecto para prompts, tools, examples y dependencies por agente. |
| **`.cursor/shared/`** | ⚠️ Convención | Referencias compartidas (skills-registry, invocation-templates, etc.); no requerido por Cursor. |

**Buenas prácticas aplicadas**

- Reglas con **description** clara para "Apply Intelligently".
- **alwaysApply: false** para no saturar contexto en cada chat.
- Skills con formato oficial (carpeta + SKILL.md, frontmatter).
- AGENTS.md como única instrucción de alto nivel en raíz; el detalle técnico vive en `.cursor/`.
