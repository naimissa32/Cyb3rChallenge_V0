# Suggest Pipeline — Flujo de generación de escenario V1

Documenta el recorrido completo desde que el usuario escribe su prompt
hasta que el escenario queda listo para generar.

---

## Diagrama de flujo

```
FRONTEND                         API ROUTE                        SERVICIOS EXTERNOS
scenario-creator.tsx             /api/simulation/suggest          ─────────────────────
─────────────────────            ───────────────────────

[Usuario escribe prompt]
         │
         │  POST /api/simulation/suggest
         │  { prompt: string }
         ▼
┌─────────────────────────────────────────────────────────────────┐
│                      RATE LIMIT CHECK                           │
│              20 req/min por IP · windowMs: 60s                  │
└─────────────────────────────────────────────────────────────────┘
         │ OK                              │ FAIL
         │                                ▼
         │                        429 Too Many Requests
         │
         ▼
┌─────────────────────────────────────────────────────────────────┐
│              LAYER 1 — REGEX PRE-FILTER                         │
│              lib/simulation/coach-guard.ts                      │
│                                                                 │
│  Evalúa el prompt con 4 grupos de patrones:                     │
│                                                                 │
│  OFF_TOPIC_PATTERNS       → sports, weather, jailbreaks...      │
│  NON_CYBER_CONTEXT        → historia, geografía, precios...     │
│  STRONG_CYBERSEC          → términos técnicos específicos       │
│                             (CVE exacto, ransomware, SQLi,      │
│                             lateral movement, mimikatz, etc.)   │
│  WEAK_CYBERSEC            → términos genéricos ambiguos         │
│                             (security, hacker, cloud, breach)   │
│                                                                 │
│  Lógica de clasificación:                                       │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  OFF_TOPIC match?                → "offtopic"           │   │
│  │  conflict (cyber + no-cyber ctx) → "ambiguous"          │   │
│  │  strong_hits ≥ 1, sin conflicto  → "cybersec"  ◄──────  │   │
│  │  weak_hits ≥ 2,  sin conflicto  → "cybersec"   ◄──────  │   │
│  │  cualquier otra combinación     → "ambiguous"           │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  Un único término fuerte (CVE, kerberoasting, SSRF, etc.)      │
│  es suficiente para clasificar como "cybersec" sin pasar        │
│  por el modelo de intención. Dos señales débiles también.       │
└─────────────────────────────────────────────────────────────────┘
         │                     │                    │
    "cybersec"            "ambiguous"           "offtopic"
         │                     │                    │
         │                     ▼                    ▼
         │    ┌────────────────────────────┐   [canned response]
         │    │  LAYER 2 — INTENT LLM      │   blocked: true ──────────────►
         │    │  lib/simulation/           │                              FRONTEND
         │    │  intent-classifier.ts      │                        muestra mensaje,
         │    │                            │                        SIN "Tema sugerido"
         │    │  Modelo: gpt-4.1-nano      │
         │    │  Tokens: 200 in + 80 out   │
         │    │  Costo:  ~$0.000044/call   │
         │    │  Timeout: 4s               │
         │    │                            │
         │    │  Clasifica en:             │
         │    │  IN_DOMAIN  → ALLOW        │
         │    │  AMBIGUOUS  → ASK_CLAR.    │
         │    │  OUT_DOMAIN → REDIRECT     │
         │    │  UNSAFE     → BLOCK        │
         │    │                            │
         │    │  Si timeout / API error:   │
         │    │  FAIL-SAFE → ASK_CLAR.     │ ← no fail-open en ambiguous
         │    └────────────────────────────┘
         │              │ ALLOW            │ ASK_CLARIFICATION
         │              │                 │ REDIRECT / BLOCK / timeout
         │              │                 ▼
         │              │          [canned response]
         │              │          blocked: true ──────────────────────────►
         │              │
         └──────────────┘
                  │ prompt permitido
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│             AUTH (opcional, no bloquea)                         │
│             Supabase getUser() → userId                         │
└─────────────────────────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│         LAYER 3 — ENRIQUECIMIENTO EN PARALELO                   │
│         Promise.allSettled([newsEnrichment, userProfile])       │
│                                                                 │
│   ┌──────────────────────────────┐  ┌─────────────────────────┐ │
│   │  NEWS ENRICHMENT             │  │  USER PROFILE           │ │
│   │                              │  │  Prisma · userProfile   │ │
│   │  CACHE TRIGGERS (broad/free):│  │                         │ │
│   │  CVE-XXXX, 2024/2025/2026,  │  │  role, sector,          │ │
│   │  "reciente"/"latest",        │  │  defaultDifficulty,     │ │
│   │  nombres de vendors...       │  │  experienceYears        │ │
│   │                              │  │                         │ │
│   │  1. fetchNews("All")         │  │  → [TRAINEE PROFILE]    │ │
│   │     cache en memoria (FREE)  │  │    bloque en el prompt  │ │
│   │     score relevancia         │  └─────────────────────────┘ │
│   │     top-3 noticias           │                              │
│   │                              │                              │
│   │  2. Si cache miss:           │                              │
│   │     ¿cumple TAVILY_TRIGGERS? │                              │
│   │     (estrictos — solo si):   │  ─────────────────────────   │
│   │     · CVE exacta             │  Tavily API (~$0.008/call)   │
│   │     · "reciente"/"latest"    │                              │
│   │     · vendor + incidente     │                              │
│   │     Año solo → NO dispara    │                              │
│   │     → [LIVE THREAT INTEL]    │                              │
│   └──────────────────────────────┘                              │
└─────────────────────────────────────────────────────────────────┘
                  │ system prompt enriquecido
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│         LAYER 4 — HAIKU SUGGESTION CALL                         │
│                                                                 │
│  Modelo:     claude-haiku-4-5-20251001                          │
│  Max tokens: 400                                                │
│  Costo:      ~$0.004/call                                       │
│                                                                 │
│  System prompt incluye (si están disponibles):                  │
│   [TRAINEE PROFILE] rol / sector / dificultad / experiencia     │
│   [RECENT NEWS CONTEXT] o [LIVE THREAT INTELLIGENCE]            │
│                                                                 │
│  Output JSON de Haiku:                                          │
│  {                                                              │
│    "message": "2-3 frases en español...",                       │
│    "refinedTopic": "15-25 palabras, técnico y específico",      │
│    "suggestedRole": "ciso|security-engineer|soc-analyst|...",   │
│    "suggestedSector": "...",    ← omitido si perfil tiene sector│
│    "suggestedDifficulty": "..." ← omitido si perfil tiene diff. │
│  }                                                              │
└─────────────────────────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│         PROFILE OVERRIDES (solo usuarios autenticados)          │
│                                                                 │
│  Los valores del onboarding siempre tienen prioridad sobre      │
│  la inferencia de Haiku:                                        │
│                                                                 │
│  profile.defaultDifficulty → result.suggestedDifficulty         │
│  profile.sector            → result.suggestedSector             │
│                                                                 │
│  suggestedRole NO se sobreescribe — es el personaje del         │
│  escenario (ciso/soc-analyst/security-engineer/student),        │
│  taxonomía distinta al rol de onboarding del usuario            │
│  (defender/attacker/builder/risk-manager/learner/consultant).   │
│                                                                 │
│  Sin perfil (usuario anónimo): Haiku infiere los tres campos.   │
└─────────────────────────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│         COHERENCE CHECK (bilingüe)                              │
│                                                                 │
│  7 grupos de regex EN + ES validan que refinedTopic contenga    │
│  al menos una señal de seguridad real:                          │
│                                                                 │
│  · Técnicas:  attack, breach, exfiltrat, lateral, escalat...   │
│  · Cloud:     misconfigur, container escape, iam.escalat...     │
│  · Identidad: mfa.bypass, kerberoast, pass-the-hash, lsass...  │
│  · Vulns:     sqli, xss, ssrf, rce, path.traversal...          │
│  · Sistemas:  siem, edr, soar, pentest, red.team...            │
│  · Frameworks: iam, rbac, pam, zero.trust...                   │
│  · Español:   ataque, escalación, permisos, exfiltración...    │
│                                                                 │
│  Si no pasa → refinedTopic = prompt original (fallback seguro)  │
│                                                                 │
│  Ejemplo antes: "abuso de permisos IAM en fintech" → FALLBACK  │
│  Ejemplo ahora: "abuso de permisos IAM en fintech" → OK        │
└─────────────────────────────────────────────────────────────────┘
                  │
                  │  Log estructurado (JSON):
                  │  { ts, l1, l2_action, l2_confidence,
                  │    cache_hit, tavily_fired, blocked,
                  │    coherence_passed, cost_usd_estimate }
                  │
                  │  SuggestResult { message, refinedTopic,
                  │    suggestedRole?, suggestedSector?,
                  │    suggestedDifficulty?, blocked? }
                  ▼
FRONTEND — scenario-creator.tsx · PromptAssistant
─────────────────────────────────────────────────
         │
         ├── blocked: true  →  muestra mensaje de coach
         │                     SIN tarjeta "Tema sugerido"
         │
         └── blocked: false →  auto-aplica refinedTopic/role/sector/difficulty
                                muestra mensaje de coach
                                muestra tarjeta "TEMA SUGERIDO"
                                botón "Usar este" (si el usuario quiere ajustar)
                                topic indicator actualizado en el form
                                │
                                ▼
                        [Usuario hace clic en "Generate Scenario"]
                                │
                                │  POST /api/simulation/generate
                                │  { topic, role?, sector?, difficulty? }
                                ▼
                        Generación completa del escenario
                        (pipeline separado — ver generate-pipeline.md)
                                │
                                ▼
                        redirect → /simulation/[id]/brief
```

---

## Costo estimado por llamada al pipeline

| Paso | Modelo | Costo estimado | Condición |
|------|--------|---------------|-----------|
| Layer 1 — regex | — | $0 | siempre |
| Layer 2 — intent | gpt-4.1-nano | ~$0.000044 | solo si "ambiguous" |
| Layer 3 — news cache | — | $0 | si hay cache hit |
| Layer 3 — Tavily | Tavily API | ~$0.008 | cache miss + CVE/reciente/vendor+incidente |
| Layer 4 — sugerencia | claude-haiku-4-5 | ~$0.004 | siempre (si no bloqueado) |
| **Total típico** | | **~$0.004** | prompt cybersec con señal fuerte, cache hit |
| **Total con L2** | | **~$0.004044** | prompt ambiguo, L2 exitoso |
| **Total máximo** | | **~$0.012** | ambiguous + Tavily live |

> El trigger de año solo (ej: "ataque de 2024") ya NO dispara Tavily — solo busca
> en cache (gratis). Tavily se reserva para CVEs exactas, keywords de frescura
> temporal, o menciones de vendor + contexto de incidente.

---

## Señales fuertes vs. débiles (Layer 1)

La clasificación ya no trata todos los hits como iguales.

**STRONG** — 1 solo match es suficiente para "cybersec":
- Malware específico: `ransomware`, `phishing`, `rootkit`, `botnet`, `RAT`, `beacon`...
- Técnicas: `lateral movement`, `kerberoasting`, `pass-the-hash`, `DCSync`, `LSASS`...
- Vulns: `CVE-XXXX`, `SQLi`, `XSS`, `SSRF`, `RCE`, `path traversal`, `deserialization`...
- Cloud: `container escape`, `S3 exposure`, `IAM privilege escalation`, `SSRF metadata`...
- Identidad: `MFA bypass`, `session hijacking`, `JWT forgery`, `golden ticket`...
- Herramientas: `Cobalt Strike`, `Mimikatz`, `BloodHound`, `Metasploit`, `Impacket`...
- Respuesta: `incident response`, `CSIRT`, `digital forensics`, `threat hunting`...
- Frameworks: `MITRE ATT&CK`, `kill chain`, `TTP`, `IOC`, `OWASP`...

**WEAK** — se necesitan 2+ matches para "cybersec":
- `security`, `hacker`, `cloud`, `attack`, `breach`, `vulnerability`, `threat`
- `seguridad`, `hackeo`, `ataque`, `amenaza`, `incidente`, `credencial`

---

## Fuente de cada campo en SuggestResult

| Campo | Usuario anónimo | Usuario autenticado |
|---|---|---|
| `message` | Haiku (siempre) | Haiku (siempre) |
| `refinedTopic` | Haiku → coherence check | Haiku → coherence check |
| `suggestedRole` | Haiku infiere (personaje del escenario) | Haiku infiere (personaje del escenario) |
| `suggestedSector` | Haiku infiere | **Perfil de onboarding** (`UserProfile.sector`) |
| `suggestedDifficulty` | Haiku infiere | **Perfil de onboarding** (`UserProfile.defaultDifficulty`) |
| `blocked` | Pipeline (L1/L2) | Pipeline (L1/L2) |

> **Distinción importante de roles:**
> `UserProfile.role` = rol laboral del usuario en onboarding (`defender`, `attacker`, `builder`, `risk-manager`, `learner`, `consultant`).
> `suggestedRole` = personaje que jugará en el escenario (`ciso`, `security-engineer`, `soc-analyst`, `student`).
> Son taxonomías distintas. El rol de onboarding se usa como contexto para Haiku; el personaje del escenario lo infiere Haiku según el tipo de incidente.

---

## Comportamiento del fail-safe (Layer 2)

| L1 result | L2 result | Acción |
|-----------|-----------|--------|
| `cybersec` | — (no se llama) | Continúa al pipeline |
| `ambiguous` | `ALLOW` | Continúa al pipeline |
| `ambiguous` | `ASK_CLARIFICATION` | Bloqueado con canned response |
| `ambiguous` | `REDIRECT` | Bloqueado con canned response |
| `ambiguous` | `BLOCK` | Bloqueado con canned response |
| `ambiguous` | `null` (timeout/error) | **Fail-safe: ASK_CLARIFICATION** |
| `offtopic` | — (no se llama) | Bloqueado inmediatamente |

> Antes: L2 timeout siempre dejaba pasar (fail-open).
> Ahora: L2 timeout en prompt ambiguo pide clarificación (fail-safe).

---

## Archivos involucrados

```
app/api/simulation/suggest/route.ts      ← orquestador del pipeline
lib/simulation/coach-guard.ts            ← Layer 1: regex classifier (strong/weak)
lib/simulation/intent-classifier.ts     ← Layer 2: GPT-4.1-nano intent
lib/news/news-fetcher.ts                 ← Layer 3: cache de noticias
lib/research/tavily-client.ts            ← Layer 3: live threat intel (strict triggers)
components/simulation/scenario-creator.tsx  ← frontend (PromptAssistant)
```
