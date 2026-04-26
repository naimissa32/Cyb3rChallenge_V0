---
name: git
description: Git conventions for branches and commits in Cyb3rChallenge
globs: []
---

# Git Conventions

## Branch Naming

```
<type>/<scope>/<description>
```

**Types:** `feature`, `fix`, `hotfix`, `refactor`, `docs`, `style`, `test`, `chore`

```bash
# Good
feature/challenge-creator/ai-chat-integration
fix/gameplay/timer-synchronization
docs/agents/add-git-manager-docs

# Bad
feature/new-stuff          # too vague
feat/chat                  # wrong prefix (feat vs feature)
feature/ChallengeCreator   # wrong case
```

## Commit Authorization (MANDATORY)

**NEVER create a git commit without explicit user permission.**

Before running `git commit`:
1. Show the proposed commit message (type, scope, subject, body)
2. Ask: "¿Puedo hacer el commit?"
3. Wait for confirmation before executing

This applies even when the user says "/commit" — present the message first, commit after approval.

## Commit Messages (Conventional Commits)

```
<type>(<scope>): <subject>

<body — optional>

<footer — optional>
```

**Rules:**
- **type**: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `ci`
- **subject**: imperative mood, no period, max 50 chars, lowercase after colon
- **body**: narrativo por archivo/módulo — explicá qué cambió y por qué, no solo el qué
- **footer**: `Closes #123`, `BREAKING CHANGE: ...`

## Tono narrativo del body (OBLIGATORIO)

El body no es una lista genérica de cambios. Es una explicación clara, agrupada por archivo o módulo, que cuenta la historia de qué problema existía y cómo se resolvió.

**Estructura:**

```
<archivo o módulo>:
- Qué se cambió y por qué — el contexto importa
- Si había un bug: describir la causa raíz, no solo el síntoma
- Si era una mejora: explicar qué comportamiento nuevo habilita
```

**Reglas de tono:**
- Escribir en español para el body, inglés para subject y términos técnicos
- Ser específico: nada de "fix bug" o "improve performance" sin contexto
- Si un cambio tiene causa raíz, mencionarla: "retornaba null porque...", "bloqueaba al usuario cuando..."
- Agrupar por archivo cuando hay múltiples cambios — no mezclar todo en una lista plana

**Ejemplo correcto:**
```
fix(simulation): handle clarifying state in frontend and fix classifier failures

scenario-creator.tsx:
- Agrega `clarifying: true` state al PromptAssistant — cuando el AI hace
  una pregunta de clarificación no se auto-aplica el resultado ni se muestra
  la tarjeta "TEMA SUGERIDO"
- Auto-focus del input con placeholder "Respondé la pregunta del coach..."
  para que el usuario sepa que tiene que responder

suggest/route.ts:
- Fix crítico: el classifier retornaba null y bloqueaba al usuario con un
  error. Ahora si el classifier no está disponible, el pipeline pasa directo
  a Haiku (fail-open) en lugar de bloquear
- Agrega SCOPE ENFORCEMENT al system prompt de Haiku — segunda capa de
  control de dominio cuando el classifier GPT-4.1-nano no está disponible

intent-classifier.ts:
- Elimina la validación estricta de enriched_prompt en GENERATE — si el
  modelo lo omite, el caller usa el prompt original como fallback en lugar
  de descartar silenciosamente toda la respuesta
```

**Ejemplo incorrecto (no hacer esto):**
```
fix(simulation): various bug fixes

- Fixed classifier
- Updated frontend
- Added enforcement
```
