# V2 Roadmap — Features diferidas del onboarding V1

Este archivo documenta features que fueron explícitamente diferidas a V2 durante el diseño del onboarding V1.
No implementar en V1 sin revisión de producto.

## WarRoom Mode como opción de formato

**Status:** Diferido a V2
**Contexto:** En V1 se redujo `PreferredFormat` a `terminal | panel` para simplificar el onboarding.
WarRoom (presión real, timer agresivo, eventos de escalada) quedó documentado pero fuera del flujo de onboarding.

**V2 plan:**
- Agregar `warroom` a `PreferredFormat` como tercera opción en `step-experience.tsx`
- Requiere UI de advertencia (⚠ Alta presión) con descripción del modo
- Activar timers reducidos y `attackerEvents` más frecuentes en el generador

## Role Override mid-session

**Status:** Diferido a V2
**Contexto:** En V1 el rol se configura en onboarding y no puede cambiarse por prompt durante el challenge.
Detectamos que usuarios quieren explorar "¿cómo resolvería esto un CISO?" sin cambiar su perfil base.

**V2 plan:**
- UI: botón "Resolver como..." en el panel de challenge (no en el onboarding)
- Backend: `SimulationSession.overrideRoleId String?` para capturar el rol alternativo
- `suggest/route.ts`: detectar `overrideRoleId` y ajustar el contexto del prompt
- El perfil base (onboarding) no se modifica; el override es solo para esa sesión

**Nota:** `detectRoleMismatch()` en suggest/route.ts detecta cuando el usuario pide resolver "como [otro rol]"
y retorna `blocked: true` con mensaje para ir a configuración. En V2 esto se reemplazaría por el override UI.

## Multi-rol profile

**Status:** Diferido a V2
**Contexto:** En V1 cada usuario tiene exactamente 1 rol activo. Las métricas de historial están agrupadas
por sesión, no por rol.

**V2 plan:**
- UI: múltiples "perfiles" por usuario (cada uno con roleId + contextId + stack)
- DB: `UserProfileSlot` model con FK a `User` y a `Role`
- `/simulation/profile` muestra historial segmentado por rol (ya parcialmente preparado con `SimulationSession.roleId`)
- Switcher de perfil activo en el dashboard

## Catalog de typicalAttacks como entidades

**Status:** Diferido a V3
**Contexto:** En V1 `typicalAttacks` es `String[]` en el modelo `Role`. Si en el futuro los ataques
necesitan atributos propios (descripción, MITRE ID, dificultad), migrar a tabla `Attack` + junction `RoleAttack`.
Por ahora son labels de string y la tabla `roles` es suficiente.
