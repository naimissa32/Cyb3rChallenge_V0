# Sugerencia proactiva de Skills

## Regla

Durante cualquier tarea, **detectar si un skill disponible es relevante** y sugerirlo antes de proceder manualmente.

## Cuándo sugerir

Revisar la lista de skills activos al inicio de cada tarea. Si alguno aplica, mencionarlo con una línea breve:

> "El skill `nombre-skill` puede ayudar aquí. ¿Lo uso?"

Esperar confirmación antes de invocarlo.

## Mapa de triggers → skills

| Situación detectada | Skill a sugerir |
|---|---|
| Hacer deploy / push a producción | `deploy-to-vercel` |
| Crear o revisar componentes UI | `building-components`, `frontend-design` |
| Revisar accesibilidad o diseño web | `web-design-guidelines` |
| Escribir código React / Next.js | `vercel-react-best-practices`, `next-best-practices` |
| Refactorizar props o arquitectura de componentes | `vercel-composition-patterns` |
| Optimizar performance o caché en Next.js | `next-cache-components` |
| Migrar a versión nueva de Next.js | `next-upgrade` |
| Trabajar con Vercel AI SDK / streamText / generateText | `ai-sdk` |
| Construir UI de chat o asistente IA | `ai-elements` |
| Revisar o mejorar prompts de LLM | `ai-prompt-engineering-safety-review` |
| Revisar un challenge generado | `challenge-review` |
| Diseñar estrategia de negocio o pricing | `business-strategy` |
| Optimizar queries o schema de Postgres | `supabase-postgres-best-practices` |
| Trabajar con Supabase (auth, RLS, realtime, etc.) | `supabase` |
| Crear durable workflows / colas | `workflow` |
| Construir UIs desde specs JSON | `core`, `react`, `react-native` |
| Comparar cambios visuales de UI | `before-and-after` |
| Implementar ecommerce con UCP | `ucp` |
| Trabajar con React Native / Expo | `vercel-react-native-skills`, `react-native` |

## Tono de sugerencia

Breve, no invasivo. Una línea, antes de empezar. Ejemplo:

> "Veo que vamos a refactorizar componentes — el skill `vercel-composition-patterns` tiene patrones específicos para esto. ¿Lo activo?"

No interrumpir si el skill ya fue usado en la misma sesión para la misma tarea.
