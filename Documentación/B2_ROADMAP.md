# B2 — Roadmap de Mejoras

Decisiones y sugerencias aprobadas para implementar en la fase B2.
Se va actualizando a medida que surgen en conversación.

---

## Gameplay

### Timer y tiempo de juego
- **Reducir el timer global de 14 a 10 minutos** — 14 minutos es demasiado holgado; con los eventos del atacante a los 2, 4 y 7 minutos, la presión real ocurre en la primera mitad. 10 minutos crea urgencia desde el primer momento.
- **Explorar timers por stage** — los stages (Alert/Investigation/Discovery/Containment) hoy son decorativos. En B2 considerar hacerlos funcionales: cada stage tiene su propio countdown, y si el usuario no avanza en ese stage, hay consecuencias (threat sube, el atacante avanza).

### Investigación obligatoria
- Hoy un usuario que conoce los comandos puede ejecutar todo en 60 segundos sin leer nada.
- En B2, considerar que las acciones de contención no estén disponibles hasta haber completado los pasos de investigación correspondientes (gateado por stage, no solo por unlock de acción individual).

### Terminal — Acciones bloqueadas
- *(Fixed en B1)* El terminal mostraba output de éxito aunque la acción estuviera locked — confundía al usuario. Corregido para mostrar un mensaje de "acción no disponible aún".
- En B2: considerar hints más ricos cuando una acción está locked — sugerir qué comando debería ejecutar el usuario para desbloquearla.

---

## Debrief — Attack Path

### Rediseño del Attack Path
El Attack Path actual muestra el estado técnico final de cada nodo (compromised/contained/safe), lo cual genera una lectura errónea: el usuario siente que falló en los nodos que aparecen en rojo, cuando en realidad esos nodos fueron comprometidos como parte inevitable del escenario.

**Propuesta aprobada para B2:**
- **Attacker**: separado visualmente como "THREAT ORIGIN" — no es un nodo que el usuario debía defender, es el adversario.
- **Nodos investigados** (IAM, EC2, Role): mostrar con pill "🔍 DETECTADO" en amber — el usuario los encontró e investigó.
- **Nodos contenidos**: mostrar con pill "✓ CONTENIDO" en verde — el usuario los resolvió.
- **S3 protegido**: mostrar como "🛡 SEGURO" en verde — el dato crítico nunca fue exfiltrado.
- **Header de sección**: agregar métricas resumen ("3 investigados · 3 contenidos · S3 protegido").
- **Eliminar labels técnicos** ("compromised", "contained", "safe") — reemplazar por el rol narrativo de cada nodo.

### Badge de resultado
- "CONTENIDO ✓" → **"ATAQUE MITIGADO ✓"** — lenguaje más claro y orientado al logro del usuario.
- En caso de falla: "ATAQUE NO CONTENIDO ✗".

---

## Audio

### Archivos de sonido pendientes
El sistema de audio está implementado (hooks + Howler.js) pero los archivos no están incluidos en el repo aún.

**Música de fondo:**
- `public/audio/challenge-theme.mp3` — track ambient/cyberpunk para gameplay

**Sonidos de UI** (pack "Interface Sounds" de kenney.nl, CC0):
- `public/audio/ui/click.mp3` — clic en acción del panel
- `public/audio/ui/locked.mp3` — intento de acción bloqueada
- `public/audio/ui/keystroke.mp3` — tecla en terminal
- `public/audio/ui/execute.mp3` — Enter para ejecutar comando
- `public/audio/ui/success.mp3` — comando ejecutado correctamente

Fuente recomendada: `kenney.nl` → "Interface Sounds" (CC0, sin atribución requerida).

---

## Escenarios

### Variedad de challenges
- B1 cubre solo el escenario IAM Lateral Movement (hardcodeado).
- B2: sistema de escenarios dinámicos, generados o seleccionables.
- Considerar al menos 2-3 escenarios curados antes de abrir generación por IA.

---

*Última actualización: 2026-03-21*
