# Spec: Pixel Agents Gameplay — Cyb3rChallenge V1

> Estado: APROBADA
> Ultima actualizacion: 2026-05-21
> Branch objetivo: `feature/pixel-agents-gameplay` (desde `main`)

---

## Objetivo

Reemplazar el grafo de ataque estatico (@xyflow/react) por una sala de SOC
animada con pixel art, donde el jugador ve agentes que reaccionan al estado
del challenge y les da ordenes (IR actions). El pipeline de generacion, la
logica de scoring y la estructura de datos del scenario NO cambian.

**Usuario objetivo:** Analista de seguridad / estudiante que quiere practicar
Incident Response con una experiencia visual inmersiva, no un quiz ni un grafo.

**Criterios de exito:**
- [ ] El jugador puede completar un challenge de principio a fin sin ver el attack graph
- [ ] Los agentes muestran animaciones segun el estado del game (idle/typing/reading/alert)
- [ ] Ejecutar una IR action cambia visualmente el agente correspondiente
- [ ] Un attacker event dispara alerta visual (overlay rojo + agentes en alert state)
- [ ] El scoring / SkillProfile funciona igual que antes (tests existentes pasan)
- [ ] Flujo completo: noticia sugerida -> 1 click -> generate -> SOC room -> debrief

---

## Decisiones cerradas

| Decision | Resolucion |
|----------|-----------|
| Branch base | `main` + cherry-pick MITRE/NIST (commits 9345999, 17a6a5b) |
| Attack graph | Reemplazado totalmente, sin modo hibrido |
| Entrada al challenge | Opcion A con default pre-sugerido (noticia/CVE del dia) |
| Brief screen | Rivera habla al entrar a la sala; brief completo en panel colapsable |
| Sprites paleta | CSS filter verde terminal en V1 (tinte, no reescribir PNGs) |
| Audio | Desactivado en V1 |
| SimulationStore logica | Intacta, solo cambia la capa de render |
| Desktop first | Si, no hay optimizacion mobile en V1 |

---

## Stack tecnico

```yaml
framework: Next.js 16+ (App Router)
language: TypeScript strict
styling: Tailwind CSS v4
canvas: Canvas 2D (extraido de pixel-agents webview-ui/src)
characters: sprites PNG (JIK-A-4 Metro City pack — open source, MIT)
state: Zustand + immer (sin cambios)
pixel-agents: MIT — copyright header obligatorio en cada archivo copiado
```

---

## Comandos

```bash
npm run dev
npx tsc --noEmit   # OBLIGATORIO antes de cada commit
npm run lint
npm test
```

---

## Estructura del proyecto (delta sobre main)

```
components/
├── soc-room/                      <- NUEVO
│   ├── SocRoomCanvas.tsx          <- Canvas renderer + game loop
│   ├── AgentPopover.tsx           <- Popover de acciones al clickear agente
│   ├── AttackerAlert.tsx          <- Overlay rojo en attacker events
│   ├── hooks/
│   │   └── useSocRoom.ts          <- Bridge: SimulationStore -> canvas imperativo
│   ├── office/                    <- Extraido de pixel-agents (con copyright)
│   │   ├── engine/
│   │   ├── sprites/
│   │   ├── layout/
│   │   └── types.ts
│   └── config/
│       └── soc-layout.ts          <- Layout fijo SOC (4 agentes, paleta oscura)
│
├── simulation/
│   ├── soc-shell.tsx              <- NUEVO — orquestador del flujo de juego
│   ├── debrief-screen.tsx         <- Sin cambios
│   └── [ELIMINAR]
│       ├── attack-graph.tsx
│       ├── nodes/
│       ├── edges/
│       ├── action-panel.tsx
│       ├── workspace-tabs.tsx
│       └── simulation-shell.tsx   <- Reemplazado por soc-shell.tsx
│
app/
└── (dashboard)/simulation/
    ├── page.tsx                   <- NUEVO: entrada con noticia pre-sugerida
    └── play/[sessionId]/
        └── page.tsx               <- Sin cambios estructurales
```

---

## Mapeo Game State -> SOC Room

```typescript
// 4 agentes fijos
const SOC_AGENTS = {
  "tier1":     { name: "Rivera",  role: "Tier 1 Analyst"    },
  "forensics": { name: "Chen",    role: "Forensics Analyst" },
  "teamlead":  { name: "Okafor",  role: "Team Lead"         },
  "ops":       { name: "Petrov",  role: "Ops Engineer"      },
}

// IR action -> agente + animacion
const ACTION_TO_AGENT = {
  "assess-alert":       { agentId: "tier1",     animation: "reading" },
  "collect-evidence":   { agentId: "forensics", animation: "typing"  },
  "analyze-indicators": { agentId: "forensics", animation: "reading" },
  "map-attack":         { agentId: "teamlead",  animation: "typing"  },
  "assess-impact":      { agentId: "teamlead",  animation: "reading" },
  "contain-primary":    { agentId: "ops",       animation: "typing"  },
  "contain-secondary":  { agentId: "ops",       animation: "typing"  },
  "eradicate-root":     { agentId: "ops",       animation: "typing"  },
  "verify-recover":     { agentId: "teamlead",  animation: "reading" },
  "document-findings":  { agentId: "tier1",     animation: "typing"  },
}

// Attacker event -> overlay rojo + todos en "alert" por 3s
```

---

## Interaccion del jugador

1. Clic en agente -> AgentPopover con acciones disponibles para ese agente
2. Rivera speech bubble al entrar -> mensaje de brief corto + boton "Read full brief"
3. Acciones bloqueadas por FSM -> opacity-50, no clickeables

---

## Limites

**Siempre:** copyright MIT en archivos de pixel-agents, tsc sin errores, scoring intacto
**Preguntar:** cambios al SimulationStore types, nuevas deps npm, cambios de schema
**Nunca:** modificar pipeline de generacion AI, usar `any`, commitear sin aprobacion

---

## Testing

- Tests existentes del simulation-store y rubric-engine deben pasar sin cambios
- No hay tests de Canvas en V1
- Test manual del flujo completo documentado en cada tarea

---

## Phase 2 — Plan tecnico

### Componentes y dependencias

```
[A] Branch setup           <- independiente, primero
 └─> [B] Extraer pixel-agents  <- depende de A
      └─> [C] Bridge hook      <- depende de B (necesita el engine)
           ├─> [D] SocShell    <- depende de C
           │    └─> [F] Flujo completo  <- depende de D + E
           └─> [E] Entrada UI  <- depende de A (independiente de C)
```

### Orden de implementacion

```
1. SETUP        Branch + cherry-pick + limpiar archivos a borrar
2. EXTRACCION   Copy pixel-agents webview-ui, adaptar para Next.js
3. BRIDGE       useSocRoom() — conectar Zustand -> canvas
4. SOC SHELL    soc-shell.tsx — orquestador React del flujo
5. ENTRADA      Pagina de entrada con noticia pre-sugerida
6. INTEGRACION  Flujo completo end-to-end
```

### Riesgos y mitigacion

| Riesgo | Probabilidad | Mitigacion |
|--------|-------------|------------|
| Canvas API incompatible con SSR (Next.js) | Alta | `"use client"` + dynamic import con `ssr: false` |
| Estado imperativo del canvas vs React | Media | Bridge hook con useEffect + ref, nunca renderizar canvas desde React state |
| Sprites sin paleta cyberpunk se ven fuera de lugar | Alta | CSS filter dia 1, documentar como V2 |
| Animaciones de pixel-agents acopladas a VS Code transport | Media | Reemplazar transport con event emitter simple |

---

## Phase 3 — Tasks

### T1: Branch setup
- [ ] Crear `feature/pixel-agents-gameplay` desde `main`
- [ ] Cherry-pick commits MITRE/NIST: `9345999` luego `17a6a5b`
- [ ] Borrar archivos obsoletos: `attack-graph.tsx`, `nodes/`, `edges/`,
      `action-panel.tsx`, `workspace-tabs.tsx`, `simulation-shell.tsx`
- [ ] Desinstalar `@xyflow/react` de package.json
- Acceptance: `npx tsc --noEmit` pasa, `npm run dev` levanta sin errores
- Verify: `git log --oneline | head -5` muestra los cherry-picks
- Files: package.json, components/simulation/* (borrar)

### T2: Extraer pixel-agents
- [ ] Clonar pixel-agents repo localmente (fuera del proyecto)
- [ ] Copiar `webview-ui/src/office/` -> `components/soc-room/office/`
- [ ] Copiar assets PNG (sprites, tiles) -> `public/assets/soc-room/`
- [ ] Agregar copyright header MIT en cada archivo copiado
- [ ] Eliminar: transport/, editor/ (no necesarios), SettingsModal, ChangelogModal
- [ ] Adaptar imports rotos (VS Code API refs -> stubs o eliminar)
- [ ] Agregar CSS filter verde al sprite class
- Acceptance: el engine carga sin errores de TS; `npx tsc --noEmit` pasa
- Verify: render del canvas en una pagina de prueba `/dev/soc-test`
- Files: components/soc-room/office/*, public/assets/soc-room/*

### T3: Bridge hook useSocRoom
- [ ] Crear `components/soc-room/hooks/useSocRoom.ts`
- [ ] Suscribirse a SimulationStore: executedActions, threatLevel, currentStage, scenario
- [ ] Implementar `mapToAgentStates()`: ActionId[] -> AgentState[]
- [ ] Push de estados al engine imperativo via useEffect
- [ ] Implementar `handleAgentClick(agentId)` -> lista de acciones disponibles
- [ ] Implementar attacker event listener -> dispara "alert" en todos los agentes
- Acceptance: ejecutar "assess-alert" en el store -> Rivera cambia a animation "reading"
- Verify: test manual en `/dev/soc-test` con store mockeado
- Files: components/soc-room/hooks/useSocRoom.ts, components/soc-room/config/soc-layout.ts

### T4: SocRoomCanvas + AgentPopover
- [ ] Crear `components/soc-room/SocRoomCanvas.tsx` ("use client")
- [ ] Montar canvas con `useRef` + inicializar engine en `useEffect`
- [ ] Conectar `useSocRoom()` al canvas
- [ ] Crear `components/soc-room/AgentPopover.tsx`: muestra acciones disponibles
      al clickear un agente, ejecuta `executeAction()` del store
- [ ] Crear `components/soc-room/AttackerAlert.tsx`: overlay rojo + texto del evento
- [ ] Aplicar CSS filter verde a los sprites via className
- Acceptance: popover aparece al clickear agente; accion ejecutada actualiza el store
- Verify: test manual, verificar que el score cambia al ejecutar una accion
- Files: components/soc-room/SocRoomCanvas.tsx, AgentPopover.tsx, AttackerAlert.tsx

### T5: SocShell — orquestador del flujo
- [ ] Crear `components/simulation/soc-shell.tsx` ("use client")
- [ ] Maneja GameScreen: "brief" | "playing" | "debrief"
- [ ] En "playing": renderiza SocRoomCanvas + AttackerAlert + TopBar minimalista
- [ ] Rivera speech bubble al entrar: mensaje corto del scenario.narrative
- [ ] Boton "Read full brief" abre panel lateral colapsable con el narrative completo
- [ ] En "debrief": renderiza DebriefScreen existente (sin cambios)
- [ ] Timer y attacker events conectados al store (ya existe la logica)
- Acceptance: flujo brief-speech -> playing -> debrief funciona end-to-end
- Verify: completar el challenge con document-findings llega al debrief
- Files: components/simulation/soc-shell.tsx

### T6: Pagina de entrada con noticia pre-sugerida
- [ ] Crear o actualizar `app/(dashboard)/simulation/page.tsx`
- [ ] Llamar a `GET /api/news` para obtener una noticia reciente como default
- [ ] Input pre-llenado con la noticia, editable
- [ ] Boton "GENERATE CHALLENGE" -> llama a POST /api/simulation/generate
- [ ] Loading state con mensaje "Analyzing threat intelligence..."
- [ ] On success -> redirect a `/simulation/play/[sessionId]`
- Acceptance: flujo completo desde la pagina de entrada funciona
- Verify: 3 plays end-to-end con topics distintos
- Files: app/(dashboard)/simulation/page.tsx

### T7: Integracion final + limpieza
- [ ] Verificar que `npx tsc --noEmit` pasa con 0 errores
- [ ] Verificar que tests existentes pasan (`npm test`)
- [ ] Borrar pagina `/dev/soc-test` (era solo para desarrollo)
- [ ] Documentar el flujo en CLAUDE.md (actualizar seccion "Estado Actual")
- [ ] Commit final con mensaje descriptivo
- Acceptance: todos los criterios de exito de la spec estan cumplidos
- Verify: checklist de criterios de exito al inicio de este documento
- Files: CLAUDE.md, varios (cleanup)
