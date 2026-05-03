import type { MitreTechniqueId, NistMappingEntry } from "@/types/mitre-nist"

/**
 * Catálogo de 10 técnicas MITRE ATT&CK más comunes en el contexto del producto.
 *
 * Cada entry define:
 * - Los artifacts que el LLM DEBE generar (no invención libre)
 * - Los IoCs canónicos verificables post-generación
 * - Las traps que son semánticamente correctas por fase NIST
 *
 * Fuente: MITRE ATT&CK Enterprise v15 + análisis de challenges generados.
 */
export const NIST_MAPPING_CATALOG: NistMappingEntry[] = [
  // ─────────────────────────────────────────────────────────────────────────
  // T1566 — Phishing (TA0001 Initial Access)
  // ─────────────────────────────────────────────────────────────────────────
  {
    techniqueId: "T1566",
    techniqueName: "Phishing",
    tacticId: "TA0001",
    tacticName: "Initial Access",
    scenarioCategory: "social-eng",
    tags: ["phishing", "email", "credential-theft", "mfa", "initial-access", "spearphishing"],
    requiredArtifacts: [
      {
        kind: "timeline",
        description: "Email headers y metadata del mensaje malicioso inicial",
        keyTerms: ["From:", "Reply-To:", "X-Originating-IP", "DKIM", "SPF", "DMARC", "Received:"],
      },
      {
        kind: "cloudtrail",
        description: "Log de autenticación que muestra acceso desde IP o ubicación inusual",
        keyTerms: ["login", "authentication", "IP", "geo:", "user-agent", "oauth", "session", "sign-in"],
      },
    ],
    keyIndicators: [
      {
        name: "IP geolocation mismatch",
        terms: ["geo:", "country:", "location:", "unusual location", "new device", "IP mismatch"],
        nistPhase: "detection",
      },
      {
        name: "Email spoofing indicators",
        terms: ["SPF", "DKIM", "DMARC", "fail", "softfail", "Reply-To", "From mismatch"],
        nistPhase: "detection",
      },
      {
        name: "Credential reuse / spray",
        terms: ["multiple login", "password spray", "brute force", "failed attempt", "credential"],
        nistPhase: "containment",
      },
    ],
    nistPhaseConstraints: {
      detection: {
        requiredActions: [
          "collect-evidence MUST include email headers — metadata del mensaje es evidencia forense primaria",
          "analyze-indicators MUST correlate IP de autenticación con geolocalización del usuario",
        ],
        forbiddenPatterns: [
          "No contener la cuenta antes de analizar el alcance del phishing campaign — pueden haber más víctimas",
        ],
        canonicalTraps: [
          {
            archetype: "T5",
            nistPhase: "detection",
            techniqueSpecificDescription:
              "Seguir analizando headers de email cuando ya hay evidencia de acceso activo — el atacante ya tiene credenciales válidas mientras el analista revisa el mensaje original",
          },
        ],
      },
      containment: {
        requiredActions: [
          "contain-primary MUST disable the compromised account AND revoke active sessions",
          "contain-secondary DEBE verificar si otros usuarios recibieron el mismo email (scope del campaign)",
        ],
        forbiddenPatterns: [
          "Bloquear solo el email del remitente sin resetear credenciales comprometidas",
          "Resetear credenciales sin revocar sesiones activas existentes",
        ],
        canonicalTraps: [
          {
            archetype: "T2",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Bloquear solo la cuenta del primer usuario comprometido sin verificar si el phishing campaign alcanzó a más empleados — el atacante puede tener acceso secundario",
          },
          {
            archetype: "T1",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Bloquear la cuenta inmediatamente antes de analizar el alcance — invalida la evidencia forense de sesión activa",
          },
        ],
      },
      eradication: {
        requiredActions: [
          "eradicate-root DEBE incluir reset de MFA y revocación de tokens OAuth además de password reset",
          "Verificar si el atacante creó reglas de forwarding o aplicaciones OAuth autorizadas",
        ],
        forbiddenPatterns: [
          "Reset solo del password sin verificar persistence via OAuth apps o email forwarding rules",
        ],
        canonicalTraps: [
          {
            archetype: "T3",
            nistPhase: "eradication",
            techniqueSpecificDescription:
              "Revocar inmediatamente los tokens OAuth sin exportar primero el audit log de accesos — se pierde evidencia forense de qué datos fueron accedidos durante el compromiso",
          },
        ],
      },
      recovery: {
        requiredActions: [
          "verify-recover DEBE confirmar que no quedan sesiones activas del atacante",
          "Verificar que no existan reglas de inbox forwarding creadas durante el compromiso",
        ],
        forbiddenPatterns: [
          "Restaurar acceso sin verificar que todas las persistence mechanisms fueron eliminadas",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "recovery",
            techniqueSpecificDescription:
              "Restaurar acceso del usuario sin verificar que las OAuth apps maliciosas y reglas de forwarding fueron eliminadas — el atacante mantiene acceso persistente",
          },
        ],
      },
      postIncident: {
        requiredActions: [
          "document-findings DEBE incluir lista completa de usuarios afectados y datos posiblemente exfiltrados",
          "Documentar timeline de acceso para evaluar si se requiere notificación regulatoria",
        ],
        forbiddenPatterns: [
          "Cerrar el incidente sin determinar qué datos fueron accedidos durante el período de compromiso",
        ],
        canonicalTraps: [
          {
            archetype: "T6",
            nistPhase: "post-incident",
            techniqueSpecificDescription:
              "Documentar solo 'cuenta comprometida, password reseteado' sin incluir la lista de datos a los que el atacante tuvo acceso",
          },
        ],
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // T1078 — Valid Accounts (TA0001 Initial Access / TA0004 Privilege Escalation)
  // ─────────────────────────────────────────────────────────────────────────
  {
    techniqueId: "T1078",
    techniqueName: "Valid Accounts",
    tacticId: "TA0001",
    tacticName: "Initial Access",
    scenarioCategory: "identity",
    tags: ["valid-accounts", "credential-abuse", "iam", "cloud-identity", "lateral-movement", "privilege-escalation"],
    requiredArtifacts: [
      {
        kind: "cloudtrail",
        description: "Logs de autenticación y actividad IAM con accesos desde cuentas legítimas pero en contextos anómalos",
        keyTerms: ["AssumeRole", "sts:", "ConsoleLogin", "CreateSession", "AccessKey", "auth", "login"],
      },
      {
        kind: "trust-policy",
        description: "IAM policy o configuración de acceso que muestra los permisos de la cuenta comprometida",
        keyTerms: ["Principal", "Action", "Resource", "Effect", "Allow", "iam:", "policy"],
      },
    ],
    keyIndicators: [
      {
        name: "Anomalous authentication pattern",
        terms: ["unusual time", "off-hours", "new region", "new IP", "different device", "anomalous"],
        nistPhase: "detection",
      },
      {
        name: "Privilege escalation via valid account",
        terms: ["AssumeRole", "privilege", "elevated", "admin", "root", "sts:AssumeRole"],
        nistPhase: "detection",
      },
      {
        name: "Lateral movement indicators",
        terms: ["lateral", "pivot", "additional account", "cross-account", "federation"],
        nistPhase: "containment",
      },
    ],
    nistPhaseConstraints: {
      detection: {
        requiredActions: [
          "collect-evidence MUST include auth logs showing the anomalous access pattern",
          "analyze-indicators DEBE mapear todos los recursos accedidos con la cuenta comprometida",
        ],
        forbiddenPatterns: [
          "Deshabilitar la cuenta antes de mapear completamente qué recursos fueron accedidos",
        ],
        canonicalTraps: [
          {
            archetype: "T5",
            nistPhase: "detection",
            techniqueSpecificDescription:
              "Continuar analizando el origen de las credenciales cuando el atacante ya está pivotando a otros recursos con la cuenta válida",
          },
        ],
      },
      containment: {
        requiredActions: [
          "contain-primary MUST disable the specific credentials (not the entire account if service account)",
          "contain-secondary DEBE revocar todas las sesiones activas y tokens derivados de la cuenta comprometida",
        ],
        forbiddenPatterns: [
          "Cambiar solo la contraseña sin revocar los access keys o tokens de sesión existentes",
          "Deshabilitar la cuenta sin investigar si el atacante creó backdoor credentials",
        ],
        canonicalTraps: [
          {
            archetype: "T1",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Deshabilitar la cuenta inmediatamente antes de recolectar evidencia de qué acciones realizó — se pierde el trail de actividad maliciosa",
          },
          {
            archetype: "T2",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Revocar solo las credenciales visibles sin verificar si el atacante creó access keys adicionales o roles con trust relationships",
          },
        ],
      },
      eradication: {
        requiredActions: [
          "eradicate-root DEBE auditar y eliminar cualquier backdoor creado (nuevas keys, roles, usuarios)",
          "Revisar todas las políticas IAM modificadas durante el período de compromiso",
        ],
        forbiddenPatterns: [
          "Rotar solo las credenciales conocidas sin hacer un audit completo de cambios IAM durante el compromiso",
        ],
        canonicalTraps: [
          {
            archetype: "T3",
            nistPhase: "eradication",
            techniqueSpecificDescription:
              "Eliminar las credenciales comprometidas sin hacer primero un audit de los cambios IAM — el atacante puede haber creado persistence mechanisms que quedan activos",
          },
        ],
      },
      recovery: {
        requiredActions: [
          "verify-recover DEBE confirmar que no existen usuarios, roles o access keys creados por el atacante",
          "Implementar alertas para detectar recurrencia del patrón de acceso anómalo",
        ],
        forbiddenPatterns: [
          "Restaurar operaciones sin verificar que el atacante no dejó backdoors IAM",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "recovery",
            techniqueSpecificDescription:
              "Reactivar la cuenta sin confirmar que todas las persistence mechanisms del atacante fueron eliminadas del entorno IAM",
          },
        ],
      },
      postIncident: {
        requiredActions: [
          "document-findings DEBE incluir timeline completo de accesos y recursos comprometidos",
          "Documentar qué datos o servicios estuvieron expuestos durante el período de compromiso",
        ],
        forbiddenPatterns: [
          "Documentar solo 'credenciales comprometidas' sin cuantificar el alcance de acceso",
        ],
        canonicalTraps: [
          {
            archetype: "T6",
            nistPhase: "post-incident",
            techniqueSpecificDescription:
              "Cerrar el incidente sin documentar el blast radius — qué recursos fueron accedidos, qué datos podrían haber sido exfiltrados",
          },
        ],
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // T1190 — Exploit Public-Facing Application (TA0001 Initial Access)
  // ─────────────────────────────────────────────────────────────────────────
  {
    techniqueId: "T1190",
    techniqueName: "Exploit Public-Facing Application",
    tacticId: "TA0001",
    tacticName: "Initial Access",
    scenarioCategory: "appsec",
    tags: ["exploit", "rce", "cve", "web-app", "public-facing", "sqli", "deserialization", "initial-access"],
    requiredArtifacts: [
      {
        kind: "timeline",
        description: "Web server / WAF / proxy logs mostrando el request malicioso y el exploit",
        keyTerms: ["GET", "POST", "HTTP", "400", "500", "payload", "request", "WAF", "blocked", "403"],
      },
      {
        kind: "terminal-output",
        description: "Output de análisis forense del proceso o sistema comprometido post-exploit",
        keyTerms: ["process", "pid", "shell", "whoami", "id", "netstat", "connection", "listen"],
      },
    ],
    keyIndicators: [
      {
        name: "Exploit attempt in web logs",
        terms: ["payload", "injection", "traversal", "union select", "exec(", "cmd=", "../", "base64"],
        nistPhase: "detection",
      },
      {
        name: "Post-exploit activity",
        terms: ["reverse shell", "webshell", "wget", "curl", "chmod", "python -c", "bash -i"],
        nistPhase: "detection",
      },
      {
        name: "CVE identifier",
        terms: ["CVE-", "vulnerability", "patch", "version"],
        nistPhase: "eradication",
      },
    ],
    nistPhaseConstraints: {
      detection: {
        requiredActions: [
          "collect-evidence MUST include web server logs covering the window of the exploit",
          "analyze-indicators DEBE identificar el CVE o vector específico del exploit",
        ],
        forbiddenPatterns: [
          "Aplicar el patch antes de preservar los logs forenses del exploit",
        ],
        canonicalTraps: [
          {
            archetype: "T3",
            nistPhase: "detection",
            techniqueSpecificDescription:
              "Aplicar el patch de seguridad inmediatamente antes de preservar los logs de la explotación — se destruye evidencia forense del vector de entrada y del impacto inicial",
          },
        ],
      },
      containment: {
        requiredActions: [
          "contain-primary MUST take the vulnerable application offline or block the attack vector at WAF/network level",
          "Determinar si el atacante logró persistence post-exploit antes de solo bloquear el vector",
        ],
        forbiddenPatterns: [
          "Solo bloquear la IP atacante sin determinar si el exploit fue exitoso y hay persistence",
        ],
        canonicalTraps: [
          {
            archetype: "T2",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Bloquear el vector del exploit en el WAF sin verificar si el atacante ya obtuvo acceso persistente (webshell, backdoor) al sistema comprometido",
          },
        ],
      },
      eradication: {
        requiredActions: [
          "eradicate-root DEBE parchear la vulnerabilidad Y eliminar cualquier persistence del atacante (webshells, backdoors)",
          "Verificar que no existan otros endpoints vulnerables a la misma técnica",
        ],
        forbiddenPatterns: [
          "Parchear la vulnerabilidad sin verificar si el atacante dejó persistence (webshells, cron jobs, usuarios)",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "eradication",
            techniqueSpecificDescription:
              "Parchear la aplicación y declararla recuperada sin verificar si el atacante instaló webshells o backdoors durante el período de acceso",
          },
        ],
      },
      recovery: {
        requiredActions: [
          "verify-recover DEBE confirmar que el patch está efectivo y que no existe ningún mecanismo de persistence del atacante",
          "Realizar un scan de vulnerabilidades post-patch para verificar la remediación",
        ],
        forbiddenPatterns: [
          "Volver a poner la aplicación en producción sin verificar la ausencia de webshells y confirmar el patch",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "recovery",
            techniqueSpecificDescription:
              "Restaurar la aplicación a producción sin un scan de vulnerabilidades post-patch — el CVE puede no estar completamente mitigado",
          },
        ],
      },
      postIncident: {
        requiredActions: [
          "document-findings DEBE incluir el CVE explotado, el vector de entrada y qué datos o sistemas estuvieron expuestos",
          "Documentar el timeline de explotación para el RCA y la evaluación de impacto regulatorio",
        ],
        forbiddenPatterns: [
          "Documentar solo 'vulnerabilidad parcheada' sin incluir el análisis de impacto y datos accedidos",
        ],
        canonicalTraps: [
          {
            archetype: "T6",
            nistPhase: "post-incident",
            techniqueSpecificDescription:
              "Cerrar con 'CVE parcheado, sistema restaurado' sin documentar qué datos o sistemas estuvieron accesibles durante el período de explotación",
          },
        ],
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // T1548 — Abuse Elevation Control Mechanism (TA0004 Privilege Escalation)
  // ─────────────────────────────────────────────────────────────────────────
  {
    techniqueId: "T1548",
    techniqueName: "Abuse Elevation Control Mechanism",
    tacticId: "TA0004",
    tacticName: "Privilege Escalation",
    scenarioCategory: "identity",
    tags: ["privilege-escalation", "sudo", "suid", "uac-bypass", "setuid", "sudoers", "linux", "windows"],
    requiredArtifacts: [
      {
        kind: "timeline",
        description: "Auth logs mostrando procesos root spawneados desde cuentas no privilegiadas o cambios en sudoers",
        keyTerms: ["/var/log/auth.log", "sudo", "su", "root", "setuid", "NOPASSWD", "sudoers"],
      },
      {
        kind: "terminal-output",
        description: "Output de análisis de configuración de sudoers y binarios con SUID/SGID",
        keyTerms: ["sudo -l", "find / -perm", "SUID", "SGID", "/etc/sudoers", "sudoers.d", "visudo"],
      },
    ],
    keyIndicators: [
      {
        name: "Root process from non-privileged account",
        terms: ["root", "uid=0", "NOPASSWD", "sudo", "setuid", "elevated"],
        nistPhase: "detection",
      },
      {
        name: "Sudoers modification",
        terms: ["sudoers", "visudo", "sudoers.d", "NOPASSWD", "/etc/sudoers"],
        nistPhase: "detection",
      },
      {
        name: "SUID binary abuse",
        terms: ["SUID", "SGID", "find -perm -4000", "setuid", "s-bit"],
        nistPhase: "detection",
      },
    ],
    nistPhaseConstraints: {
      detection: {
        requiredActions: [
          "collect-evidence MUST include /var/log/auth.log entries and output of 'sudo -l' for affected accounts",
          "analyze-indicators DEBE identificar si el abuso es via sudoers modification o SUID binary",
        ],
        forbiddenPatterns: [
          "Deshabilitar sudo globalmente antes de documentar el alcance del abuso",
        ],
        canonicalTraps: [
          {
            archetype: "T5",
            nistPhase: "detection",
            techniqueSpecificDescription:
              "Continuar analizando el origen del SUID abuse cuando ya hay evidencia de que el atacante tiene root y está escalando a otros sistemas",
          },
        ],
      },
      containment: {
        requiredActions: [
          "contain-primary DEBE revocar las credenciales específicas comprometidas y las entradas de sudoers maliciosas",
          "Verificar si el atacante creó nuevas cuentas con privilegios elevados",
        ],
        forbiddenPatterns: [
          "Deshabilitar sudo globalmente para todos los usuarios — rompe operaciones legítimas",
          "Revocar solo la cuenta visible sin revisar otras cuentas creadas durante el compromiso",
        ],
        canonicalTraps: [
          {
            archetype: "T1",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Deshabilitar sudo globalmente en respuesta a la urgencia — medida drástica que rompe procesos legítimos antes de entender el alcance del abuso",
          },
          {
            archetype: "T2",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Revocar solo la entrada de sudoers visible sin verificar si el atacante creó cuentas persistentes con privilegios elevados",
          },
        ],
      },
      eradication: {
        requiredActions: [
          "eradicate-root DEBE restaurar sudoers desde un backup confiable y auditar todos los binarios SUID",
          "Eliminar cualquier cuenta o grupo creado por el atacante durante el escalamiento",
        ],
        forbiddenPatterns: [
          "Editar sudoers manualmente sin partir de una baseline confiable",
        ],
        canonicalTraps: [
          {
            archetype: "T3",
            nistPhase: "eradication",
            techniqueSpecificDescription:
              "Restaurar sudoers sin preservar primero el estado comprometido como evidencia — se pierde el rastro de cómo se modificó para el RCA",
          },
        ],
      },
      recovery: {
        requiredActions: [
          "verify-recover DEBE confirmar que no existen SUID binaries no autorizados y que sudoers está en estado limpio",
          "Implementar monitoreo de cambios en sudoers y SUID para detectar recurrencia",
        ],
        forbiddenPatterns: [
          "Reactivar operaciones sin un scan completo de SUID binaries y revisión de sudoers",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "recovery",
            techniqueSpecificDescription:
              "Restaurar el sistema sin verificar que todos los SUID binaries maliciosos fueron eliminados — el atacante puede haber dejado múltiples vectores de escalamiento",
          },
        ],
      },
      postIncident: {
        requiredActions: [
          "document-findings DEBE incluir root cause (misconfigured sudoers vs SUID abuse), cuentas afectadas y acciones realizadas con root",
          "Documentar medidas de hardening implementadas (sudo logging, SUID audit automatizado)",
        ],
        forbiddenPatterns: [
          "Documentar solo 'sudoers restaurado' sin incluir el root cause analysis completo",
        ],
        canonicalTraps: [
          {
            archetype: "T6",
            nistPhase: "post-incident",
            techniqueSpecificDescription:
              "Cerrar sin documentar las medidas de hardening específicas implementadas para prevenir recurrencia del abuso de sudo/SUID",
          },
        ],
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // T1552 — Unsecured Credentials (TA0006 Credential Access)
  // ─────────────────────────────────────────────────────────────────────────
  {
    techniqueId: "T1552",
    techniqueName: "Unsecured Credentials",
    tacticId: "TA0006",
    tacticName: "Credential Access",
    scenarioCategory: "cloud",
    tags: ["credentials", "secrets", "hardcoded", "env-vars", "git-leak", "secret-scanning", "credential-access"],
    requiredArtifacts: [
      {
        kind: "terminal-output",
        description: "Output de secret scanning mostrando credentials expuestas en código, configs o variables de entorno",
        keyTerms: ["secret", "password", "token", "api_key", "API_KEY", "AWS_SECRET", "private_key", "credential"],
      },
      {
        kind: "timeline",
        description: "Git history o deployment logs mostrando cuándo se expusieron las credenciales y quién tuvo acceso",
        keyTerms: ["commit", "push", "deploy", "env", "config", ".env", "exposure", "git log"],
      },
    ],
    keyIndicators: [
      {
        name: "Hardcoded credentials in code",
        terms: ["hardcoded", "plaintext", "password=", "secret=", "token=", "api_key=", "AWS_ACCESS"],
        nistPhase: "detection",
      },
      {
        name: "Credentials in git history",
        terms: ["git", "commit", "history", "blame", "repository", "exposed", "leaked"],
        nistPhase: "detection",
      },
      {
        name: "Credential usage from external IP",
        terms: ["external IP", "unauthorized", "anomalous", "unexpected region", "different actor"],
        nistPhase: "containment",
      },
    ],
    nistPhaseConstraints: {
      detection: {
        requiredActions: [
          "collect-evidence MUST include secret scanning output identifying all exposed credentials",
          "analyze-indicators DEBE determinar cuánto tiempo estuvieron expuestas y si fueron utilizadas",
        ],
        forbiddenPatterns: [
          "Rotar los secrets antes de verificar si ya fueron utilizados por un actor malicioso",
        ],
        canonicalTraps: [
          {
            archetype: "T5",
            nistPhase: "detection",
            techniqueSpecificDescription:
              "Seguir escaneando el repositorio para encontrar más secrets mientras las credenciales conocidas ya están siendo utilizadas por un actor externo",
          },
        ],
      },
      containment: {
        requiredActions: [
          "contain-primary DEBE revocar TODAS las credenciales expuestas identificadas, no solo las más críticas",
          "Verificar en los logs de los servicios afectados si las credenciales fueron usadas maliciosamente",
        ],
        forbiddenPatterns: [
          "Rotar solo las credenciales de mayor privilegio sin revocar también las de menor privilegio expuestas",
          "Eliminar el archivo con credenciales del repositorio sin revocar primero las credenciales (aún son válidas en git history)",
        ],
        canonicalTraps: [
          {
            archetype: "T2",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Revocar solo las API keys más críticas sin rotar también los tokens de menor privilegio que igualmente estaban expuestos",
          },
        ],
      },
      eradication: {
        requiredActions: [
          "eradicate-root DEBE purgar las credenciales del git history (git filter-branch o BFG) además de rotar los secrets",
          "Implementar git-secrets o similar para prevenir futuros commits con credenciales",
        ],
        forbiddenPatterns: [
          "Solo hacer commit del archivo limpio sin purgar el git history — las credenciales siguen accesibles en el historial",
        ],
        canonicalTraps: [
          {
            archetype: "T3",
            nistPhase: "eradication",
            techniqueSpecificDescription:
              "Eliminar las credenciales del código actual sin purgar el git history — cualquiera con acceso al repositorio puede recuperar las credenciales del historial",
          },
        ],
      },
      recovery: {
        requiredActions: [
          "verify-recover DEBE confirmar que el secret scanning retorna cero findings y que el git history está limpio",
          "Verificar que los nuevos secrets están en un secrets manager (Vault, AWS Secrets Manager) y no en código",
        ],
        forbiddenPatterns: [
          "Declarar recuperado después de rotar los secrets sin verificar que el git history fue purgado",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "recovery",
            techniqueSpecificDescription:
              "Confirmar que los nuevos secrets están rotados sin verificar que el git history no contiene las versiones anteriores",
          },
        ],
      },
      postIncident: {
        requiredActions: [
          "document-findings DEBE incluir todos los secrets expuestos, duración de la exposición y evidencia de uso malicioso o ausencia de uso",
          "Documentar la implementación del secrets management y los controles preventivos agregados",
        ],
        forbiddenPatterns: [
          "Cerrar sin documentar si las credenciales expuestas fueron efectivamente utilizadas por actores no autorizados",
        ],
        canonicalTraps: [
          {
            archetype: "T6",
            nistPhase: "post-incident",
            techniqueSpecificDescription:
              "Cerrar con 'secrets rotados, repositorio limpio' sin documentar si hubo uso malicioso de las credenciales durante el período de exposición",
          },
        ],
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // T1021 — Remote Services (TA0008 Lateral Movement)
  // ─────────────────────────────────────────────────────────────────────────
  {
    techniqueId: "T1021",
    techniqueName: "Remote Services",
    tacticId: "TA0008",
    tacticName: "Lateral Movement",
    scenarioCategory: "network",
    tags: ["lateral-movement", "rdp", "ssh", "smb", "remote-services", "network", "pivoting"],
    requiredArtifacts: [
      {
        kind: "cloudtrail",
        description: "Network / authentication logs mostrando conexiones remotas desde sistemas comprometidos a nuevos targets",
        keyTerms: ["SSH", "RDP", "SMB", "connection", "port 22", "port 3389", "login", "authentication", "remote"],
      },
      {
        kind: "timeline",
        description: "Timeline de eventos de red mostrando el patrón de movimiento lateral entre sistemas",
        keyTerms: ["lateral", "pivot", "source IP", "destination IP", "internal", "hop", "spread"],
      },
    ],
    keyIndicators: [
      {
        name: "Internal-to-internal connection pattern",
        terms: ["internal IP", "east-west", "lateral", "pivoting", "internal connection", "10.", "192.168.", "172."],
        nistPhase: "detection",
      },
      {
        name: "Remote service authentication",
        terms: ["SSH login", "RDP session", "SMB authentication", "NTLM", "Kerberos", "pass-the-hash"],
        nistPhase: "detection",
      },
      {
        name: "Scope of lateral spread",
        terms: ["additional host", "multiple systems", "spread", "reachable", "compromised hosts"],
        nistPhase: "containment",
      },
    ],
    nistPhaseConstraints: {
      detection: {
        requiredActions: [
          "collect-evidence MUST include network flow logs showing lateral movement pattern",
          "analyze-indicators DEBE mapear el grafo completo de sistemas alcanzados desde el punto de entrada",
        ],
        forbiddenPatterns: [
          "Aislar el primer sistema comprometido antes de mapear el alcance del movimiento lateral",
        ],
        canonicalTraps: [
          {
            archetype: "T5",
            nistPhase: "detection",
            techniqueSpecificDescription:
              "Seguir mapeando el movimiento lateral cuando el atacante ya está exfiltrando datos desde los sistemas alcanzados",
          },
        ],
      },
      containment: {
        requiredActions: [
          "contain-primary DEBE aislar TODOS los sistemas comprometidos identificados, no solo el inicial",
          "contain-secondary DEBE bloquear los puertos de remote services a nivel de red para prevenir spread adicional",
        ],
        forbiddenPatterns: [
          "Aislar solo el sistema de origen del movimiento lateral sin bloquear los sistemas ya comprometidos",
          "Bloquear el puerto SSH/RDP sin verificar cuántos sistemas ya fueron alcanzados",
        ],
        canonicalTraps: [
          {
            archetype: "T2",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Contener solo el sistema inicial del movimiento lateral sin aislar los sistemas secundarios ya comprometidos — el atacante mantiene acceso desde múltiples puntos",
          },
        ],
      },
      eradication: {
        requiredActions: [
          "eradicate-root DEBE limpiar persistence en TODOS los sistemas afectados por el movimiento lateral",
          "Rotar credenciales de servicios remotos usadas durante el movimiento lateral",
        ],
        forbiddenPatterns: [
          "Limpiar solo el sistema inicial sin verificar persistence en los sistemas alcanzados por lateral movement",
        ],
        canonicalTraps: [
          {
            archetype: "T3",
            nistPhase: "eradication",
            techniqueSpecificDescription:
              "Remediar el primer sistema comprometido sin preservar primero los artefactos forenses de los otros sistemas alcanzados por el movimiento lateral",
          },
        ],
      },
      recovery: {
        requiredActions: [
          "verify-recover DEBE validar que todos los sistemas afectados fueron limpiados y que no hay más movimiento lateral activo",
          "Implementar network segmentation para prevenir East-West movement sin restricciones",
        ],
        forbiddenPatterns: [
          "Reactivar sistemas sin verificar que el movimiento lateral fue completamente erradicado en todos los hosts",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "recovery",
            techniqueSpecificDescription:
              "Restaurar el sistema inicial sin confirmar que los sistemas secundarios alcanzados por lateral movement también fueron limpiados",
          },
        ],
      },
      postIncident: {
        requiredActions: [
          "document-findings DEBE incluir el mapa completo del movimiento lateral (qué sistemas, qué credenciales, qué datos)",
          "Documentar las medidas de network segmentation implementadas para prevenir recurrencia",
        ],
        forbiddenPatterns: [
          "Documentar solo el punto de entrada sin mapear el alcance completo del movimiento lateral",
        ],
        canonicalTraps: [
          {
            archetype: "T6",
            nistPhase: "post-incident",
            techniqueSpecificDescription:
              "Cerrar documentando solo el sistema inicial sin incluir el mapa completo de sistemas alcanzados y datos potencialmente exfiltrados durante el lateral movement",
          },
        ],
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // T1053 — Scheduled Task/Job (TA0003 Persistence)
  // ─────────────────────────────────────────────────────────────────────────
  {
    techniqueId: "T1053",
    techniqueName: "Scheduled Task/Job",
    tacticId: "TA0003",
    tacticName: "Persistence",
    scenarioCategory: "soc-ops",
    tags: ["persistence", "cron", "scheduled-task", "crontab", "at", "systemd-timer", "windows-task-scheduler"],
    requiredArtifacts: [
      {
        kind: "timeline",
        description: "Logs de creación de scheduled tasks / cron jobs maliciosos con timestamps",
        keyTerms: ["cron", "crontab", "CRON", "scheduled task", "at ", "/etc/cron", "systemd timer", "schtasks"],
      },
      {
        kind: "terminal-output",
        description: "Output del análisis de cron jobs activos y scheduled tasks en el sistema comprometido",
        keyTerms: ["crontab -l", "cron.d", "cron.daily", "schtasks /query", "systemctl list-timers"],
      },
    ],
    keyIndicators: [
      {
        name: "Malicious cron job / scheduled task",
        terms: ["cron", "crontab", "*/5", "@reboot", "schtasks", "Task Scheduler", "systemd timer"],
        nistPhase: "detection",
      },
      {
        name: "Persistence via recurring execution",
        terms: ["persistence", "backdoor", "recurring", "every minute", "reboot", "startup"],
        nistPhase: "detection",
      },
    ],
    nistPhaseConstraints: {
      detection: {
        requiredActions: [
          "collect-evidence MUST include full listing of cron jobs / scheduled tasks on affected systems",
          "analyze-indicators DEBE identificar el payload ejecutado por el task y qué hace",
        ],
        forbiddenPatterns: [
          "Eliminar el scheduled task antes de analizar el payload que ejecuta",
        ],
        canonicalTraps: [
          {
            archetype: "T3",
            nistPhase: "detection",
            techniqueSpecificDescription:
              "Eliminar el cron job malicioso inmediatamente sin analizar primero el script o payload que ejecuta — se pierde información sobre el alcance del compromiso",
          },
        ],
      },
      containment: {
        requiredActions: [
          "contain-primary DEBE deshabilitar el scheduled task malicioso Y el proceso que actualmente está ejecutando",
          "Verificar que no existen copias del task en otros sistemas del entorno",
        ],
        forbiddenPatterns: [
          "Solo matar el proceso actual sin eliminar el scheduled task — volverá a ejecutarse",
        ],
        canonicalTraps: [
          {
            archetype: "T2",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Terminar el proceso malicioso actual sin deshabilitar el scheduled task — el proceso se reiniciará en el próximo ciclo de ejecución",
          },
        ],
      },
      eradication: {
        requiredActions: [
          "eradicate-root DEBE eliminar el scheduled task, el payload asociado, y cualquier archivo de persistence creado por el task",
          "Auditar todos los scheduled tasks del sistema para encontrar variantes",
        ],
        forbiddenPatterns: [
          "Eliminar solo el cron job sin eliminar también el script/payload que ejecutaba",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "eradication",
            techniqueSpecificDescription:
              "Eliminar el cron job malicioso sin eliminar el script que ejecutaba — el script sigue en el filesystem y puede ser re-scheduled",
          },
        ],
      },
      recovery: {
        requiredActions: [
          "verify-recover DEBE confirmar que no existen scheduled tasks no autorizados y que el payload fue eliminado",
          "Implementar monitoreo de creación de nuevos scheduled tasks",
        ],
        forbiddenPatterns: [
          "Declarar el sistema limpio sin verificar todos los scheduled tasks existentes",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "recovery",
            techniqueSpecificDescription:
              "Restaurar operaciones sin hacer un audit completo de scheduled tasks — el atacante puede haber creado variantes o copias del task malicioso",
          },
        ],
      },
      postIncident: {
        requiredActions: [
          "document-findings DEBE documentar el payload del scheduled task, su propósito y el período de ejecución",
          "Documentar qué acciones realizó el task durante el tiempo que estuvo activo",
        ],
        forbiddenPatterns: [
          "Cerrar documentando solo 'cron job eliminado' sin analizar qué ejecutó durante su tiempo activo",
        ],
        canonicalTraps: [
          {
            archetype: "T6",
            nistPhase: "post-incident",
            techniqueSpecificDescription:
              "Documentar la eliminación del cron job sin analizar qué hizo el payload durante el período de ejecución activa",
          },
        ],
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // T1486 — Data Encrypted for Impact (TA0040 Impact) — Ransomware
  // ─────────────────────────────────────────────────────────────────────────
  {
    techniqueId: "T1486",
    techniqueName: "Data Encrypted for Impact",
    tacticId: "TA0040",
    tacticName: "Impact",
    scenarioCategory: "ransomware",
    tags: ["ransomware", "encryption", "impact", "data-encryption", "ransom", "backup", "recovery"],
    requiredArtifacts: [
      {
        kind: "timeline",
        description: "Timeline de eventos de cifrado — qué sistemas, cuándo, qué porcentaje de archivos afectados",
        keyTerms: ["encrypted", "ransomware", "extension", ".locked", ".enc", "ransom note", "README", "cipher"],
      },
      {
        kind: "cloudtrail",
        description: "Backup / storage logs mostrando el estado de los backups y si fueron alcanzados",
        keyTerms: ["backup", "snapshot", "S3", "retention", "versioning", "delete", "volume", "restore"],
      },
    ],
    keyIndicators: [
      {
        name: "Ransomware encryption activity",
        terms: ["encrypted", "extension change", "ransom note", ".locked", ".enc", "cipher", "mass file modification"],
        nistPhase: "detection",
      },
      {
        name: "Backup availability",
        terms: ["backup", "snapshot", "restore point", "immutable", "air-gap", "offline"],
        nistPhase: "containment",
      },
    ],
    nistPhaseConstraints: {
      detection: {
        requiredActions: [
          "assess-alert DEBE determinar inmediatamente el scope del cifrado — qué sistemas y qué porcentaje de archivos",
          "collect-evidence DEBE preservar el ransom note y samples de archivos cifrados ANTES de cualquier acción",
        ],
        forbiddenPatterns: [
          "Intentar pagar el rescate o contactar a los atacantes antes de evaluar la disponibilidad de backups",
          "Reiniciar sistemas cifrados antes de preservar evidencia forense",
        ],
        canonicalTraps: [
          {
            archetype: "T1",
            nistPhase: "detection",
            techniqueSpecificDescription:
              "Aislar y apagar sistemas cifrados antes de verificar el estado de los backups — puede interrumpir el cifrado en progreso pero destruye evidencia forense valiosa",
          },
        ],
      },
      containment: {
        requiredActions: [
          "contain-primary DEBE aislar los sistemas cifrados de la red para prevenir spread adicional",
          "ANTES de contener: verificar disponibilidad y estado de backups (¿están también cifrados?)",
        ],
        forbiddenPatterns: [
          "Iniciar recovery desde backup sin aislar primero los sistemas comprometidos — el ransomware cifrará también los sistemas restaurados",
          "Aislar sistemas sin verificar si el ransomware se está ejecutando actualmente en otros sistemas",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Iniciar el proceso de recovery desde backup sin aislar primero los sistemas activos infectados — el ransomware infectará también los sistemas restaurados",
          },
        ],
      },
      eradication: {
        requiredActions: [
          "eradicate-root DEBE identificar y eliminar el binario del ransomware, los mecanismos de persistence y el vector de entrada inicial",
          "Verificar que el vector de entrada (generalmente phishing o RCE) también fue erradicado",
        ],
        forbiddenPatterns: [
          "Restaurar backups sin eliminar primero el ransomware y su mecanismo de persistence — se cifrará nuevamente",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "eradication",
            techniqueSpecificDescription:
              "Restaurar datos desde backup sin eliminar primero el ransomware del sistema — el malware cifrará los datos restaurados nuevamente",
          },
        ],
      },
      recovery: {
        requiredActions: [
          "verify-recover DEBE confirmar que el sistema está limpio de malware antes de restaurar datos desde backup",
          "Verificar la integridad de los backups antes de iniciar la restauración",
        ],
        forbiddenPatterns: [
          "Restaurar desde backups comprometidos o sin verificar integridad",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "recovery",
            techniqueSpecificDescription:
              "Restaurar desde el backup más reciente disponible sin verificar que ese backup también no estaba cifrado o comprometido por el ransomware",
          },
        ],
      },
      postIncident: {
        requiredActions: [
          "document-findings DEBE incluir scope del cifrado, vector de entrada, costo de recovery y tiempo de inactividad",
          "Documentar el estado de los backups y las mejoras implementadas al plan de backup",
        ],
        forbiddenPatterns: [
          "Cerrar sin documentar el vector de entrada que permitió la infección",
        ],
        canonicalTraps: [
          {
            archetype: "T6",
            nistPhase: "post-incident",
            techniqueSpecificDescription:
              "Documentar 'datos restaurados desde backup' sin incluir el análisis del vector de entrada inicial, dejando la organización vulnerable a recurrencia",
          },
        ],
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // T1059 — Command and Scripting Interpreter (TA0002 Execution)
  // ─────────────────────────────────────────────────────────────────────────
  {
    techniqueId: "T1059",
    techniqueName: "Command and Scripting Interpreter",
    tacticId: "TA0002",
    tacticName: "Execution",
    scenarioCategory: "soc-ops",
    tags: ["execution", "shell", "powershell", "bash", "python", "scripting", "command-line", "edr"],
    requiredArtifacts: [
      {
        kind: "terminal-output",
        description: "EDR process telemetry o shell history mostrando los comandos maliciosos ejecutados",
        keyTerms: ["cmd.exe", "powershell", "bash", "python", "perl", "shell", "exec", "spawn", "process tree"],
      },
      {
        kind: "timeline",
        description: "Timeline de ejecución de procesos mostrando la cadena padre-hijo del proceso malicioso",
        keyTerms: ["process", "parent", "child", "spawn", "fork", "CreateProcess", "exec", "PID", "PPID"],
      },
    ],
    keyIndicators: [
      {
        name: "Suspicious script execution",
        terms: ["powershell", "bash -i", "python -c", "perl -e", "cmd /c", "wscript", "encoded command", "base64"],
        nistPhase: "detection",
      },
      {
        name: "Anomalous process parent-child relationship",
        terms: ["parent process", "child process", "spawned from", "process tree", "PPID", "unusual parent"],
        nistPhase: "detection",
      },
      {
        name: "Script file on disk",
        terms: ["script file", ".ps1", ".sh", ".py", ".bat", ".vbs", "dropper", "stager"],
        nistPhase: "eradication",
      },
    ],
    nistPhaseConstraints: {
      detection: {
        requiredActions: [
          "collect-evidence MUST include process tree and shell/script execution logs from EDR or endpoint",
          "analyze-indicators DEBE identificar el script completo ejecutado y qué hizo (network connections, file writes, etc.)",
        ],
        forbiddenPatterns: [
          "Terminar el proceso malicioso antes de hacer un memory dump o capturar el script en ejecución",
        ],
        canonicalTraps: [
          {
            archetype: "T3",
            nistPhase: "detection",
            techniqueSpecificDescription:
              "Kill el proceso malicioso inmediatamente antes de analizar el script — se pierde el código en memoria y los parámetros de ejecución que revelan el alcance del compromiso",
          },
        ],
      },
      containment: {
        requiredActions: [
          "contain-primary DEBE terminar el proceso Y eliminar el mecanismo que lo inició (no solo el PID)",
          "Bloquear la ejecución del interpreter específico si es innecesario para el rol del sistema",
        ],
        forbiddenPatterns: [
          "Solo matar el PID sin deshabilitar el mecanismo que reiniciará el script",
        ],
        canonicalTraps: [
          {
            archetype: "T2",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Terminar el proceso del script malicioso sin eliminar el archivo del script en disco o el mecanismo de persistence que lo reiniciará",
          },
        ],
      },
      eradication: {
        requiredActions: [
          "eradicate-root DEBE eliminar el script, todos sus droppers/stagers, y los archivos descargados durante la ejecución",
          "Verificar que no existan copias del script en otros directorios o sistemas",
        ],
        forbiddenPatterns: [
          "Eliminar solo el proceso sin buscar el archivo del script en disco",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "eradication",
            techniqueSpecificDescription:
              "Limpiar el sistema principal sin buscar si el script fue copiado o ejecutado en otros endpoints de la red",
          },
        ],
      },
      recovery: {
        requiredActions: [
          "verify-recover DEBE confirmar que el interpreter está configurado con restricciones (AppLocker, WDAC, PowerShell Constrained Language Mode)",
          "Verificar que el script y sus artefactos no están presentes en ningún sistema del entorno",
        ],
        forbiddenPatterns: [
          "Restaurar operaciones sin implementar controles de execution prevention",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "recovery",
            techniqueSpecificDescription:
              "Declarar el sistema recuperado sin implementar controles que prevengan la re-ejecución del mismo tipo de script malicioso",
          },
        ],
      },
      postIncident: {
        requiredActions: [
          "document-findings DEBE incluir el script completo o su hash, las acciones realizadas y los indicadores de ejecución",
          "Documentar las restricciones de scripting implementadas como lección aprendida",
        ],
        forbiddenPatterns: [
          "Cerrar sin documentar qué hizo el script durante su tiempo de ejecución",
        ],
        canonicalTraps: [
          {
            archetype: "T6",
            nistPhase: "post-incident",
            techniqueSpecificDescription:
              "Cerrar documentando 'script malicioso eliminado' sin incluir qué acciones realizó el script durante su ejecución (qué datos exfiltró, qué puertas traseras abrió)",
          },
        ],
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // T1005 — Data from Local System (TA0009 Collection)
  // ─────────────────────────────────────────────────────────────────────────
  {
    techniqueId: "T1005",
    techniqueName: "Data from Local System",
    tacticId: "TA0009",
    tacticName: "Collection",
    scenarioCategory: "cloud",
    tags: ["collection", "data-exfiltration", "dlp", "file-access", "sensitive-data", "staging", "exfil"],
    requiredArtifacts: [
      {
        kind: "cloudtrail",
        description: "DLP / file access logs mostrando accesos masivos o inusuales a archivos sensibles",
        keyTerms: ["file access", "read", "download", "copy", "DLP", "sensitive", "classification", "bulk access"],
      },
      {
        kind: "timeline",
        description: "Timeline de accesos a datos — qué archivos, cuándo, desde qué proceso/usuario",
        keyTerms: ["accessed", "opened", "read", "downloaded", "staging", "archive", "zip", "tar", "compress"],
      },
    ],
    keyIndicators: [
      {
        name: "Bulk file access",
        terms: ["bulk", "mass access", "multiple files", "recursive", "enumerate", "list files", "find /"],
        nistPhase: "detection",
      },
      {
        name: "Data staging activity",
        terms: ["staging", "archive", "zip", "tar", "compress", "temp folder", "staging directory"],
        nistPhase: "detection",
      },
      {
        name: "Sensitive data classification",
        terms: ["sensitive", "confidential", "PII", "PCI", "PHI", "classified", "restricted", "secret"],
        nistPhase: "containment",
      },
    ],
    nistPhaseConstraints: {
      detection: {
        requiredActions: [
          "collect-evidence MUST include DLP/file access logs identifying what data was accessed",
          "analyze-indicators DEBE clasificar la sensibilidad de los datos accedidos (PII, PCI, PHI, IP)",
        ],
        forbiddenPatterns: [
          "Desconectar el sistema antes de determinar qué datos fueron accedidos y si ya fueron exfiltrados",
        ],
        canonicalTraps: [
          {
            archetype: "T5",
            nistPhase: "detection",
            techniqueSpecificDescription:
              "Continuar analizando los logs de acceso cuando el atacante ya está activamente staging y exfiltrando datos en tiempo real",
          },
        ],
      },
      containment: {
        requiredActions: [
          "contain-primary DEBE revocar el acceso del actor a los sistemas de datos MIENTRAS se preserva evidencia de qué fue accedido",
          "Verificar si los datos ya fueron exfiltrados (network egress logs) antes de declarar contenido",
        ],
        forbiddenPatterns: [
          "Revocar acceso sin primero determinar si los datos ya salieron del entorno",
        ],
        canonicalTraps: [
          {
            archetype: "T1",
            nistPhase: "containment",
            techniqueSpecificDescription:
              "Revocar inmediatamente el acceso al sistema sin analizar primero si los datos ya fueron exfiltrados — se pierde la ventana para detectar la exfiltración en progreso",
          },
        ],
      },
      eradication: {
        requiredActions: [
          "eradicate-root DEBE eliminar el acceso del actor y cualquier staging directory o archivo de exfiltración",
          "Verificar que no existen otros vectores de acceso a los mismos datos",
        ],
        forbiddenPatterns: [
          "Limpiar el sistema sin cuantificar el alcance de los datos que fueron accedidos",
        ],
        canonicalTraps: [
          {
            archetype: "T3",
            nistPhase: "eradication",
            techniqueSpecificDescription:
              "Eliminar los staging files del atacante antes de catalogar su contenido — se pierde la evidencia de exactamente qué datos fueron preparados para exfiltración",
          },
        ],
      },
      recovery: {
        requiredActions: [
          "verify-recover DEBE confirmar que no existen accesos residuales a los datos y que el DLP está activo",
          "Evaluar si se requiere notificación regulatoria basado en los datos accedidos",
        ],
        forbiddenPatterns: [
          "Declarar recuperado sin evaluar si la exposición requiere notificación a reguladores o afectados",
        ],
        canonicalTraps: [
          {
            archetype: "T4",
            nistPhase: "recovery",
            techniqueSpecificDescription:
              "Restablecer operaciones sin determinar si el breach de datos requiere notificación regulatoria (GDPR 72h, HIPAA 60 days, etc.)",
          },
        ],
      },
      postIncident: {
        requiredActions: [
          "document-findings DEBE cuantificar exactamente qué datos fueron accedidos, volumen, clasificación y destino potencial",
          "Documentar la evaluación regulatoria y si se notificó o no se requirió notificación",
        ],
        forbiddenPatterns: [
          "Cerrar el incidente sin cuantificar el alcance de los datos comprometidos",
        ],
        canonicalTraps: [
          {
            archetype: "T6",
            nistPhase: "post-incident",
            techniqueSpecificDescription:
              "Cerrar documentando 'acceso no autorizado detectado y bloqueado' sin cuantificar qué datos específicos fueron accedidos y si se requiere notificación regulatoria",
          },
        ],
      },
    },
  },
]

// ─── Lookup functions ──────────────────────────────────────────────────────

/**
 * Buscar un mapping por techniqueId exacto.
 * Retorna null si la técnica no está en el catálogo — pipeline funciona sin mapping.
 */
export function findNistMapping(techniqueId: MitreTechniqueId): NistMappingEntry | null {
  return (
    NIST_MAPPING_CATALOG.find(
      (e) => e.techniqueId === techniqueId || e.subTechniqueId === techniqueId
    ) ?? null
  )
}

/**
 * Buscar todos los mappings de una táctica MITRE.
 * Útil para recomendar técnicas relacionadas y para analytics de cobertura.
 */
export function findByTactic(tacticId: string): NistMappingEntry[] {
  return NIST_MAPPING_CATALOG.filter((e) => e.tacticId === tacticId)
}

/**
 * Buscar el mejor mapping para un topic libre.
 *
 * Algoritmo (prioridad descendente):
 * 1. Exact match en techniqueId (e.g. "T1566" en el topic)
 * 2. Partial match en techniqueName (case-insensitive)
 * 3. Match en tags (≥2 tags del entry presentes en el topic)
 *
 * Retorna null si no hay match suficientemente confiable.
 */
export function findBestMatchForTopic(topic: string): NistMappingEntry | null {
  const normalized = topic.toLowerCase()

  // 1. Exact techniqueId match (e.g. "T1566" literally in the topic)
  const techniqueIdMatch = NIST_MAPPING_CATALOG.find((e) =>
    normalized.includes(e.techniqueId.toLowerCase())
  )
  if (techniqueIdMatch) return techniqueIdMatch

  // 2. Technique name match
  const nameMatch = NIST_MAPPING_CATALOG.find((e) =>
    normalized.includes(e.techniqueName.toLowerCase())
  )
  if (nameMatch) return nameMatch

  // 3. Tag match (require ≥2 matching tags for confidence)
  let bestMatch: NistMappingEntry | null = null
  let bestScore = 0

  for (const entry of NIST_MAPPING_CATALOG) {
    const matchingTags = entry.tags.filter((tag) => normalized.includes(tag.toLowerCase()))
    if (matchingTags.length >= 2 && matchingTags.length > bestScore) {
      bestScore = matchingTags.length
      bestMatch = entry
    }
  }

  return bestMatch
}

/**
 * Listar todas las técnicas del catálogo (para UI de selección o admin).
 */
export function listCatalogTechniques(): Array<{
  techniqueId: MitreTechniqueId
  techniqueName: string
  tacticId: string
  tacticName: string
  scenarioCategory: NistMappingEntry["scenarioCategory"]
}> {
  return NIST_MAPPING_CATALOG.map((e) => ({
    techniqueId: e.techniqueId,
    techniqueName: e.techniqueName,
    tacticId: e.tacticId,
    tacticName: e.tacticName,
    scenarioCategory: e.scenarioCategory,
  }))
}
