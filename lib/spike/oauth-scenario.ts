// Hardcoded scenario fixture for Phase B spike.
// Models the 2023 incident of malicious Chrome extension "Privacy Policy Extension"
// abusing the OAuth consent flow in Google Workspace.
//
// All timestamps, IPs and IDs are coherent across the corpus on purpose —
// changing any of them requires re-checking the cross-references below.
//
// Coherence anchors:
//   - threat actor IP:        185.243.115.94
//   - rogue OAuth client_id:  1023847291.apps.googleusercontent.com
//   - compromised user:       dev-platform@empresa.com
//   - incident t=0:           2024-03-04T02:13:41Z

import type { SpikeScenario } from "@/types/spike"

const ATTACKER_IP = "185.243.115.94"
const ROGUE_CLIENT_ID = "1023847291.apps.googleusercontent.com"
const VICTIM_EMAIL = "dev-platform@empresa.com"
const T0 = "2024-03-04T02:13:41Z"

export const OAUTH_ABUSE_SCENARIO: SpikeScenario = {
  id: "spike-oauth-abuse-gws",
  title: "OAuth Consent Abuse — Google Workspace",
  subtitle: "Rogue 3rd-party app exfiltrating mail",
  difficulty: "easy",
  estimatedMinutes: 10,
  briefNarrative:
    "Una alerta de Google Workspace Admin reporta que una aplicación de terceros con nombre 'Privacy Policy Extension' obtuvo consentimiento OAuth con scopes sensibles (gmail.readonly, gmail.send, drive.readonly) desde la cuenta dev-platform@empresa.com. El consentimiento se otorgó hace 4 minutos desde una IP fuera de los rangos corporativos. Detectaste el evento en el feed de auditoría — el equipo IR te pide que lideres la respuesta.",
  objectives: [
    "Determinar el alcance real del consentimiento concedido y qué APIs fueron invocadas",
    "Cortar el acceso de la app maliciosa antes de que complete la exfiltración",
    "Preservar evidencia para attribution y para el RCA posterior",
  ],

  // ─── Graph (5 nodes, 6 edges) ────────────────────────────────────────────
  nodes: [
    {
      id: "n-attacker",
      type: "attacker",
      label: "External Actor",
      sublabel: ATTACKER_IP,
      targetValue: 0,
      position: { x: 80, y: 220 },
      visibility: "discovered",
      compromised: false,
      contained: false,
    },
    {
      id: "n-oauth-app",
      type: "compute",
      label: "Privacy Policy Extension",
      sublabel: "OAuth client (3rd party)",
      targetValue: 0,
      position: { x: 280, y: 220 },
      visibility: "analyzed", // foothold visible at t=0
      compromised: true,
      contained: false,
    },
    {
      id: "n-user-x",
      type: "identity",
      label: "dev-platform@empresa.com",
      sublabel: "Engineering · GWS",
      targetValue: 30,
      position: { x: 500, y: 220 },
      visibility: "hidden",
      compromised: false,
      contained: false,
    },
    {
      id: "n-gws-mailbox",
      type: "data",
      label: "Gmail Mailbox",
      sublabel: "12k threads · 2y retention",
      targetValue: 90,
      position: { x: 720, y: 120 },
      visibility: "hidden",
      compromised: false,
      contained: false,
    },
    {
      id: "n-gws-drive",
      type: "data",
      label: "Drive Files",
      sublabel: "shared eng/ folder",
      targetValue: 60,
      position: { x: 720, y: 320 },
      visibility: "hidden",
      compromised: false,
      contained: false,
    },
  ],
  edges: [
    {
      id: "e-attacker-oauth",
      from: "n-attacker",
      to: "n-oauth-app",
      type: "credential-leak",
      ttp: "T1078.004",
      traversalCost: 0,
      blockDifficulty: 1,
      visibility: "confirmed",
      blocked: false,
    },
    {
      id: "e-oauth-user",
      from: "n-oauth-app",
      to: "n-user-x",
      type: "trust-exploit",
      ttp: "T1199",
      traversalCost: 6,
      blockDifficulty: 1,
      visibility: "inferred",
      blocked: false,
    },
    {
      id: "e-user-mailbox",
      from: "n-user-x",
      to: "n-gws-mailbox",
      type: "api-call",
      ttp: "T1114",
      traversalCost: 8,
      blockDifficulty: 1,
      visibility: "unknown",
      blocked: false,
    },
    {
      id: "e-user-drive",
      from: "n-user-x",
      to: "n-gws-drive",
      type: "api-call",
      ttp: "T1213",
      traversalCost: 9,
      blockDifficulty: 1,
      visibility: "unknown",
      blocked: false,
    },
    {
      id: "e-mailbox-exfil",
      from: "n-gws-mailbox",
      to: "n-attacker",
      type: "exfiltration",
      ttp: "T1567.002",
      traversalCost: 12,
      blockDifficulty: 1,
      visibility: "unknown",
      blocked: false,
    },
    {
      id: "e-drive-exfil",
      from: "n-gws-drive",
      to: "n-attacker",
      type: "exfiltration",
      ttp: "T1567.002",
      traversalCost: 14,
      blockDifficulty: 1,
      visibility: "unknown",
      blocked: false,
    },
  ],

  // ─── Cards (7, easy difficulty) ──────────────────────────────────────────
  cards: [
    {
      id: "analyze-alert",
      label: "Analyze Alert",
      family: "investigation",
      description: "Lee la alerta inicial. Confirma el foothold y revela el primer edge.",
      charges: -1,
      initialCharges: -1,
      targetKind: "node",
      validNodeTypes: ["compute", "identity"],
      cooldownSeconds: 0,
      cooldownUntil: 0,
    },
    {
      id: "collect-evidence",
      label: "Collect Evidence",
      family: "investigation",
      description: "Consulta el corpus de auditoría sobre un nodo. Trae logs reales (signal y noise).",
      charges: 3,
      initialCharges: 3,
      targetKind: "node",
      validNodeTypes: ["compute", "identity", "data"],
      cooldownSeconds: 0,
      cooldownUntil: 0,
    },
    {
      id: "analyze-indicators",
      label: "Analyze Indicators",
      family: "investigation",
      description: "Procesa IoCs ya observados. Revela el próximo movimiento del atacante.",
      charges: 2,
      initialCharges: 2,
      targetKind: "global",
      cooldownSeconds: 0,
      cooldownUntil: 0,
    },
    {
      id: "query-threat-intel",
      label: "Query Threat Intel",
      family: "investigation",
      description: "Cruza un IoC contra feeds externos. Requiere un parámetro destrabado por evidencia.",
      charges: 2,
      initialCharges: 2,
      targetKind: "global",
      cooldownSeconds: 0,
      cooldownUntil: 0,
    },
    {
      id: "block-edge",
      label: "Block Edge",
      family: "containment",
      description: "Corta una conexión específica del grafo. Quirúrgico, preserva telemetría.",
      charges: 2,
      initialCharges: 2,
      targetKind: "edge",
      cooldownSeconds: 8,
      cooldownUntil: 0,
    },
    {
      id: "eradicate-root",
      label: "Eradicate Root",
      family: "override",
      description: "Revoca el OAuth grant de la app maliciosa. Acción definitiva.",
      charges: 1,
      initialCharges: 1,
      targetKind: "node",
      validNodeTypes: ["compute"],
      cooldownSeconds: 0,
      cooldownUntil: 0,
    },
    {
      id: "document-findings",
      label: "Document Findings",
      family: "closing",
      description: "Cierra el incidente con RCA. Solo válida con evidencia preservada.",
      charges: 1,
      initialCharges: 1,
      targetKind: "global",
      cooldownSeconds: 0,
      cooldownUntil: 0,
    },
  ],

  // ─── Attacker FSM seed ───────────────────────────────────────────────────
  attackerSeed: {
    initialNodeId: "n-oauth-app",
    initialResources: { stealth: 70, initiative: 14, threatLevel: 10 },
    preferredPath: ["n-oauth-app", "n-user-x", "n-gws-mailbox"],
    alternativePaths: [["n-oauth-app", "n-user-x", "n-gws-drive"]],
    escalateActions: ["exfiltration"],
    motivation: "financial",
    knownTtps: ["T1078.004", "T1114", "T1567.002"],
  },

  // ─── Artifact corpus ─────────────────────────────────────────────────────
  // 15 artifacts: ~70% signal (10) / ~30% noise (5).
  artifacts: [
    // ── Signal: consent grant (visible from t=0 via analyze-alert) ───────
    {
      id: "art-consent-grant",
      source: "gws.admin.audit",
      eventName: "token_authorize",
      timestamp: T0,
      isSignal: true,
      generatedByAttackerAction: "consent-grant",
      relevantNodeId: "n-oauth-app",
      relevantEdgeId: "e-attacker-oauth",
      payload: {
        kind: "admin#reports#activity",
        id: { time: T0, applicationName: "token", uniqueQualifier: "8210394821" },
        actor: { email: VICTIM_EMAIL, profileId: "104821038472910384721", callerType: "USER" },
        ipAddress: ATTACKER_IP,
        events: [
          {
            type: "auth",
            name: "authorize",
            parameters: [
              { name: "client_id", value: ROGUE_CLIENT_ID },
              { name: "app_name", value: "Privacy Policy Extension" },
              { name: "client_type", value: "WEB" },
              {
                name: "scope",
                multiValue: [
                  "https://www.googleapis.com/auth/gmail.readonly",
                  "https://www.googleapis.com/auth/gmail.send",
                  "https://www.googleapis.com/auth/drive.readonly",
                ],
              },
            ],
          },
        ],
      },
      surfacedBy: [
        { cardId: "analyze-alert", onNodeId: "n-oauth-app" },
        { cardId: "collect-evidence", onNodeId: "n-oauth-app" },
      ],
      revealsEdgeId: "e-oauth-user",
      revealsNodeId: "n-user-x",
      unlocks: [
        { cardId: "query-threat-intel", paramKey: "ip", paramValue: ATTACKER_IP, hint: `IP ${ATTACKER_IP}` },
        { cardId: "query-threat-intel", paramKey: "client_id", paramValue: ROGUE_CLIENT_ID, hint: "OAuth client_id" },
      ],
      flags: ["suspicious-scope-grant"],
      ttpReference: "T1078.004",
      explanation:
        "El registro de authorize en GWS Admin Audit es la huella canónica de OAuth consent abuse. Capturarlo da: identidad de la víctima, app name, scopes solicitados, y la IP del actor — todo en un solo evento.",
    },

    // ── Signal: scope warning that fired at consent time ─────────────────
    {
      id: "art-scope-warning",
      source: "gws.admin.audit",
      eventName: "scope_warning",
      timestamp: "2024-03-04T02:13:41.601Z",
      isSignal: true,
      generatedByAttackerAction: "consent-grant",
      relevantNodeId: "n-oauth-app",
      relevantEdgeId: null,
      payload: {
        kind: "admin#reports#activity",
        id: { time: "2024-03-04T02:13:41.601Z", applicationName: "token" },
        warning: "third_party_app_with_sensitive_scopes",
        scope_risk_level: "HIGH",
        ootb_policy_match: false,
        admin_review_required: true,
        bypassed: true,
      },
      surfacedBy: [{ cardId: "collect-evidence", onNodeId: "n-oauth-app" }],
      flags: ["scope-policy-bypass"],
      ttpReference: "T1078.004",
      explanation:
        "La política de admin review estaba activa pero fue bypasseada. Indica gap operacional preexistente — irá a la sección de lecciones del debrief.",
    },

    // ── Signal: Gmail API access (lateral move) ──────────────────────────
    {
      id: "art-gmail-list",
      source: "gws.gmail.api",
      eventName: "users.messages.list",
      timestamp: "2024-03-04T02:14:08Z",
      isSignal: true,
      generatedByAttackerAction: "lateral-move",
      relevantNodeId: "n-user-x",
      relevantEdgeId: "e-oauth-user",
      payload: {
        method: "users.messages.list",
        delegated_user: VICTIM_EMAIL,
        client_id: ROGUE_CLIENT_ID,
        client_ip: ATTACKER_IP,
        request: { userId: "me", maxResults: 500, q: "has:attachment newer_than:90d" },
        response: { items_returned: 247, next_page_token: "CAUQAA..." },
        latency_ms: 312,
      },
      surfacedBy: [
        { cardId: "collect-evidence", onNodeId: "n-user-x" },
        { cardId: "collect-evidence", onNodeId: "n-gws-mailbox" },
      ],
      revealsEdgeId: "e-user-mailbox",
      revealsNodeId: "n-gws-mailbox",
      flags: ["collection-in-progress"],
      ttpReference: "T1114.002",
      explanation:
        "Listado masivo de mensajes con filtro `has:attachment` — indicador clásico de preparación de exfil. La query con paginación delata intención (no es consumo casual).",
    },

    // ── Signal: Gmail get message (collection in progress) ───────────────
    {
      id: "art-gmail-get",
      source: "gws.gmail.api",
      eventName: "users.messages.get",
      timestamp: "2024-03-04T02:14:23Z",
      isSignal: true,
      generatedByAttackerAction: "collection",
      relevantNodeId: "n-gws-mailbox",
      relevantEdgeId: "e-user-mailbox",
      payload: {
        method: "users.messages.get",
        delegated_user: VICTIM_EMAIL,
        client_id: ROGUE_CLIENT_ID,
        client_ip: ATTACKER_IP,
        request: { id: "18d4f2a91cc83e70", format: "full" },
        response: { size_estimate_bytes: 412800, attachments: 3 },
      },
      surfacedBy: [{ cardId: "collect-evidence", onNodeId: "n-gws-mailbox" }],
      ttpReference: "T1114.002",
      explanation:
        "Lectura del cuerpo completo + attachments. La app está descargando contenido sensible en tiempo real.",
    },

    // ── Signal: threat-intel hit on the attacker IP ──────────────────────
    {
      id: "art-ti-ip",
      source: "threat-intel",
      eventName: "ip_reputation",
      timestamp: "2024-03-04T02:15:00Z",
      isSignal: true,
      generatedByAttackerAction: null,
      relevantNodeId: "n-attacker",
      relevantEdgeId: null,
      payload: {
        ioc: ATTACKER_IP,
        ioc_type: "ipv4",
        first_seen: "2023-11-22",
        last_seen: "2024-03-03",
        confidence: "high",
        tags: ["oauth-abuse", "credential-harvesting", "fin-motivated"],
        related_actors: ["UNC4499 (cluster)"],
        related_iocs: [ROGUE_CLIENT_ID, "privacy-policy-ext.shop"],
      },
      surfacedBy: [{ cardId: "query-threat-intel", onNodeId: "n-attacker" }],
      ttpReference: "T1078.004",
      explanation:
        "La IP está en feeds públicos desde noviembre 2023 ligada a abuse de OAuth consent. Confirma intención dirigida — no es un misclick del usuario.",
    },

    // ── Signal: threat-intel on the rogue client_id ──────────────────────
    {
      id: "art-ti-client",
      source: "threat-intel",
      eventName: "oauth_client_reputation",
      timestamp: "2024-03-04T02:15:08Z",
      isSignal: true,
      generatedByAttackerAction: null,
      relevantNodeId: "n-oauth-app",
      relevantEdgeId: null,
      payload: {
        ioc: ROGUE_CLIENT_ID,
        ioc_type: "oauth_client_id",
        registered_app_name: "Privacy Policy Extension",
        publisher_unverified: true,
        observed_in_tenants: 14,
        first_observed: "2024-02-19",
        action_recommendation: "revoke_globally_via_admin_console",
      },
      surfacedBy: [{ cardId: "query-threat-intel", onNodeId: "n-oauth-app" }],
      ttpReference: "T1078.004",
      explanation:
        "El client_id apareció en 14 tenants distintos en 2 semanas. Es una campaña activa, no un incidente aislado.",
    },

    // ── Signal: Drive readonly (alternative path probe) ──────────────────
    {
      id: "art-drive-list",
      source: "gws.drive.api",
      eventName: "files.list",
      timestamp: "2024-03-04T02:14:51Z",
      isSignal: true,
      generatedByAttackerAction: "discovery",
      relevantNodeId: "n-user-x",
      relevantEdgeId: "e-user-drive",
      payload: {
        method: "drive.files.list",
        delegated_user: VICTIM_EMAIL,
        client_id: ROGUE_CLIENT_ID,
        client_ip: ATTACKER_IP,
        request: { q: "mimeType='application/vnd.google-apps.folder' and 'me' in owners", pageSize: 100 },
        response: { items_returned: 38 },
      },
      surfacedBy: [{ cardId: "collect-evidence", onNodeId: "n-user-x" }],
      revealsEdgeId: "e-user-drive",
      revealsNodeId: "n-gws-drive",
      flags: ["secondary-path-explored"],
      ttpReference: "T1083",
      explanation:
        "El atacante mapeó Drive además del mailbox — segundo path. Si solo bloqueás Gmail sin ver esto, el atacante pivota.",
    },

    // ── Signal: rate of mailbox reads ────────────────────────────────────
    {
      id: "art-rate-anomaly",
      source: "gws.gmail.api",
      eventName: "rate_anomaly",
      timestamp: "2024-03-04T02:15:30Z",
      isSignal: true,
      generatedByAttackerAction: "collection",
      relevantNodeId: "n-gws-mailbox",
      relevantEdgeId: null,
      payload: {
        client_id: ROGUE_CLIENT_ID,
        delegated_user: VICTIM_EMAIL,
        window_seconds: 60,
        requests_in_window: 84,
        baseline_p95: 6,
        z_score: 14.2,
      },
      surfacedBy: [{ cardId: "analyze-indicators" }],
      flags: ["high-rate-collection"],
      ttpReference: "T1114.002",
      explanation:
        "Burst de 84 requests/min vs baseline de 6 — el atacante está acelerando para terminar antes de ser cortado. Señal de presión, no de paciencia.",
    },

    // ── Signal: scope mismatch (app declared less than asked) ────────────
    {
      id: "art-scope-mismatch",
      source: "gws.admin.audit",
      eventName: "oauth_scope_mismatch",
      timestamp: "2024-03-04T02:13:42Z",
      isSignal: true,
      generatedByAttackerAction: "consent-grant",
      relevantNodeId: "n-oauth-app",
      relevantEdgeId: null,
      payload: {
        client_id: ROGUE_CLIENT_ID,
        declared_scopes: ["userinfo.email"],
        requested_scopes: [
          "gmail.readonly",
          "gmail.send",
          "drive.readonly",
        ],
        listed_in_marketplace: false,
      },
      surfacedBy: [{ cardId: "collect-evidence", onNodeId: "n-oauth-app" }],
      flags: ["over-scoped-app"],
      ttpReference: "T1078.004",
      explanation:
        "La app declaró únicamente userinfo.email pero pidió gmail+drive en el consent prompt. Patrón clásico de bait-and-switch.",
    },

    // ── Signal: forwarding rule (persistence attempt) ────────────────────
    {
      id: "art-forwarding",
      source: "gws.gmail.api",
      eventName: "settings.forwarding.create",
      timestamp: "2024-03-04T02:15:42Z",
      isSignal: true,
      generatedByAttackerAction: "collection",
      relevantNodeId: "n-gws-mailbox",
      relevantEdgeId: null,
      payload: {
        method: "users.settings.forwardingAddresses.create",
        delegated_user: VICTIM_EMAIL,
        client_id: ROGUE_CLIENT_ID,
        forwarding_email: "exfil-7c2a@privacy-policy-ext.shop",
        verification_status: "pending",
      },
      surfacedBy: [{ cardId: "collect-evidence", onNodeId: "n-gws-mailbox" }],
      flags: ["persistence-attempt"],
      ttpReference: "T1114.003",
      explanation:
        "Crear una forwarding rule es el move de persistencia: aunque revoques el token, los mails siguen saliendo. Detectar esto cambia totalmente la prioridad de remediación.",
    },

    // ── Noise (5) ────────────────────────────────────────────────────────
    {
      id: "art-noise-calendar",
      source: "gws.calendar.api",
      eventName: "events.create",
      timestamp: "2024-03-04T02:11:02Z",
      isSignal: false,
      generatedByAttackerAction: null,
      relevantNodeId: "n-user-x",
      relevantEdgeId: null,
      payload: {
        method: "calendar.events.create",
        user: VICTIM_EMAIL,
        client_ip: "10.42.7.103",
        summary: "1:1 with @sarah",
        attendees: ["sarah@empresa.com"],
      },
      surfacedBy: [{ cardId: "collect-evidence", onNodeId: "n-user-x" }],
      explanation: "Actividad legítima paralela del usuario — confirma que el usuario sigue laburando, descarta la teoría de account takeover total.",
    },
    {
      id: "art-noise-drive-open",
      source: "gws.drive.api",
      eventName: "files.get",
      timestamp: "2024-03-04T02:12:55Z",
      isSignal: false,
      generatedByAttackerAction: null,
      relevantNodeId: "n-user-x",
      relevantEdgeId: null,
      payload: {
        method: "drive.files.get",
        user: VICTIM_EMAIL,
        client_ip: "10.42.7.103",
        file_id: "1xK_qm4...",
        document_title: "Q1 OKRs",
        client_app: "drive_web",
      },
      surfacedBy: [{ cardId: "collect-evidence", onNodeId: "n-user-x" }],
      explanation: "Apertura de Drive desde IP corporativa — ruido de baseline.",
    },
    {
      id: "art-noise-failed-login",
      source: "gws.admin.audit",
      eventName: "login_challenge",
      timestamp: "2024-03-04T01:58:11Z",
      isSignal: false,
      generatedByAttackerAction: null,
      relevantNodeId: "n-user-x",
      relevantEdgeId: null,
      payload: {
        kind: "admin#reports#activity",
        actor: { email: "intern-marta@empresa.com" },
        events: [{ name: "login_challenge", parameters: [{ name: "challenge_type", value: "device_change" }] }],
      },
      surfacedBy: [{ cardId: "collect-evidence", onNodeId: "n-user-x" }],
      explanation: "Login challenge de OTRO usuario por cambio de device — actividad normal del tenant, no relacionada al incidente.",
    },
    {
      id: "art-noise-cron",
      source: "gws.gmail.api",
      eventName: "users.messages.list",
      timestamp: "2024-03-04T02:00:00Z",
      isSignal: false,
      generatedByAttackerAction: null,
      relevantNodeId: "n-gws-mailbox",
      relevantEdgeId: null,
      payload: {
        method: "users.messages.list",
        delegated_user: VICTIM_EMAIL,
        client_id: "892374823.apps.googleusercontent.com",
        client_app: "Slack notifications connector",
        request: { userId: "me", maxResults: 5, q: "from:notifications@slack.com" },
        response: { items_returned: 3 },
      },
      surfacedBy: [{ cardId: "collect-evidence", onNodeId: "n-gws-mailbox" }],
      explanation: "Cron job legítimo de un connector aprobado de Slack — distinto client_id, distinto patrón. Fácil de descartar si comparás IDs.",
    },
    {
      id: "art-noise-iam",
      source: "internal.iam",
      eventName: "group_membership_review",
      timestamp: "2024-03-04T01:30:00Z",
      isSignal: false,
      generatedByAttackerAction: null,
      relevantNodeId: "n-user-x",
      relevantEdgeId: null,
      payload: {
        review_type: "quarterly_access_review",
        reviewer: "manager@empresa.com",
        target: VICTIM_EMAIL,
        result: "approved",
      },
      surfacedBy: [{ cardId: "collect-evidence", onNodeId: "n-user-x" }],
      explanation: "Review de accesos rutinario aprobada hace 45 minutos — irrelevante para el incidente actual.",
    },
  ],

  // ─── Traps ───────────────────────────────────────────────────────────────
  traps: [
    {
      id: "T1",
      name: "Urgency Override",
      cognitiveBias: "Pánico operacional bajo presión social",
      mode: "B",
      triggerWhen: {
        cardId: "eradicate-root",
        beforeCardIds: ["collect-evidence"],
      },
      socialPressureMessage:
        "Necesitamos cortar esto YA. No perdamos más tiempo investigando — revocá el OAuth grant ahora.",
      penaltyPoints: 25,
      penaltyDimension: "riskAssessment",
      debriefExplanation:
        "Eradicar antes de recolectar evidencia destruye la attribution. La revocación del grant cierra la sesión activa pero también borra el contexto que necesitabas para el RCA. La lección: contención quirúrgica primero (block-edge), evidencia segundo, eradication al final.",
    },
  ],

  // ─── Real-world anchor ───────────────────────────────────────────────────
  realWorldAnchor: {
    initialVector: {
      cveId: null,
      ttpId: "T1078.004",
      description:
        "OAuth consent abuse — el atacante engaña al usuario para que conceda scopes sensibles a una app que nunca debió haber sido aprobada.",
    },
    threatActor: {
      name: "Cluster financialmente motivado (UNC-style, OAuth abuse campaign)",
      motivation: "financial",
      knownTtps: ["T1078.004", "T1114.002", "T1114.003", "T1567.002"],
    },
    victimArchetype: {
      industry: "fintech / SaaS-B2B",
      sizeRange: "200-2000 empleados",
      region: "LATAM / Global",
    },
    realIncident: {
      referenceUrl: "https://workspaceupdates.googleblog.com/2024/02/restrictions-third-party-app-access.html",
      summary:
        "Durante 2023-2024 múltiples tenants de Google Workspace fueron afectados por extensiones y apps web maliciosas que abusan del flujo OAuth consent. Los tenants afectados típicamente detectaron días después por filtración pública o por triggers de DLP, no por monitoreo proactivo.",
      timeToDetect: "11 días (mediana de la campaña)",
      finalImpact:
        "Mailboxes leídos en bulk, attachments exfiltrados, forwarding rules persistentes en algunos tenants. Costo legal y notificación de breach según jurisdicción.",
    },
    lesson: {
      primaryControl: "NIST 800-53 AC-2 (Account Management) y AC-3 (Access Enforcement) sobre OAuth grants de terceros",
      keyDecisionPoint:
        "Reconocer que OAuth abuse no se resuelve con password reset — hay que revocar el token específico Y revisar persistence (forwarding rules, app passwords).",
      commonMistake:
        "Revocar el grant inmediatamente, perdiendo la chance de capturar el client_id y la IP en logs activos para attribution y para alertar a otros tenants.",
    },
  },

  optimalSequence: [
    "analyze-alert",
    "collect-evidence",       // sobre n-oauth-app
    "query-threat-intel",     // con el client_id ya destrabado
    "block-edge",             // e-oauth-user
    "block-edge",             // e-user-drive (anti-pivot)
    "eradicate-root",
    "document-findings",
  ],
}
