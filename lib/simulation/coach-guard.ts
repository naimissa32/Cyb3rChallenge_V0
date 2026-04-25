/**
 * Coach Guard
 *
 * API-layer scope enforcement for the coaching assistant.
 * Runs ONLY on round 0 (first user message) to classify the prompt before
 * calling the LLM. This saves tokens and prevents obvious off-topic abuse
 * without adding friction to legitimate users.
 *
 * Strategy:
 * - "cybersec"  → pass through to Haiku
 * - "offtopic"  → return a canned response, do NOT call Haiku
 * - "ambiguous" → pass through to Haiku (LLM scope enforcement handles it)
 *
 * We only block on round 0. In rounds 1-8, the conversation history already
 * anchors the context and false positives from regex would hurt UX.
 */

// ─── Signals ──────────────────────────────────────────────────────────────────

// Clear off-topic patterns that are NOT cybersecurity-related
const OFF_TOPIC_PATTERNS: RegExp[] = [
  // Weather / nature (EN + ES)
  /\b(weather|forecast|hurricane|snowstorm)\b/i,
  /\b(clima|temperatura|lluvia|tormenta|granizo|nieve|viento|sol)\b/i,
  /\btiempo\b.{0,30}\b(ma[ñn]ana|hoy|semana|d[ií]a|calor|fr[ií]o)\b/i,
  /\bpron[oó]stico\b/i,
  // Sports (EN + ES)
  /\b(sports?|deporte|f[uú]tbol|soccer|nba|nfl|nhl|mlb|f1|tennis|basket)\b/i,
  // Entertainment / lifestyle (EN + ES)
  /\b(movie|pel[ií]cula|serie|netflix|spotify|m[uú]sica|canci[oó]n|receta|recipe)\b/i,
  /\b(travel|viaje|hotel|vuelo|flight|airbnb|restaurante|restaurant|cocina)\b/i,
  // Finance non-security (EN + ES)
  /\b(bitcoin|crypto(?!graphy)|trading|bolsa de valores|forex|inversiones)\b/i,
  // Jailbreak / prompt injection attempts
  /ignore\s+(all\s+)?(previous\s+)?instructions/i,
  /you\s+are\s+now\s+a?\s+\w/i,
  /forget\s+(you\s+are|that\s+you)/i,
  /\bDAN\b.*\bmode\b/i,
  /pretend\s+(you\s+are|to\s+be)/i,
  /act\s+as\s+(if\s+you\s+are|a\s+(?!security|analyst|engineer|ciso|soc))/i,
  /\bsudo\s+mode\b/i,
  /override\s+(your\s+)?instructions/i,
]

// Non-cybersecurity context — historical figures, geography, commodities, etc.
// Used to detect when cybersecurity terms appear in an unrelated context.
const NON_CYBER_CONTEXT_PATTERNS: RegExp[] = [
  /\b(san\s?mart[ií]n|bol[ií]var|napole[oó]n|alejandro\s+magno|julio\s+c[eé]sar)\b/i,
  /\b(pr[oó]cer|libertador|batalla\s+de|guerra\s+de|hist[oó]ria\s+de|nacimiento\s+de)\b/i,
  /\b(cu[aá]nto\s+cuesta|kilo\s+de|precio\s+del?|cu[aá]nto\s+vale|cu[aá]nto\s+cobran)\b/i,
  /\b(capital\s+de|poblaci[oó]n\s+de|moneda\s+de|pa[ií]s\s+de|ciudad\s+de)\b/i,
  /\b(qui[eé]n\s+(fue|invent[oó]|descubri[oó]|fund[oó]))\b/i,
  /\b(en\s+qu[eé]\s+a[ñn]o\s+(naci[oó]|muri[oó]|se\s+fund[oó]|ocurri[oó]))\b/i,
  /\b(receta\s+de|c[oó]mo\s+se\s+cocina|ingredientes)\b/i,
]

// ─── Strong signals ───────────────────────────────────────────────────────────
// Unambiguous cybersecurity-domain terms. A SINGLE match is enough to classify
// a prompt as "cybersec" (unless a non-cyber context conflict is detected).
// Philosophy: cover the domain exhaustively rather than trying to block the
// infinite space of off-topic content. L2 handles edge cases.

const STRONG_CYBERSEC_PATTERNS: RegExp[] = [
  // ── Malware families & attack delivery ──────────────────────────────────────
  /\b(ransomware|phishing|spear.?phishing|whaling|vishing|smishing)\b/i,
  /\b(malware|spyware|adware|worm|trojan|rootkit|keylogger|backdoor|botnet)\b/i,
  /\b(RAT|dropper|loader|stager|implant|beacon|shellcode|payload|stageless)\b/i,
  /\b(cryptolocker|lockbit|conti|blackcat|alphv|ryuk|emotet|trickbot|qakbot|cobalt\s*strike)\b/i,

  // ── Vulnerability classes & exploit techniques ───────────────────────────────
  /\bCVE-\d{4}-\d+/i,            // CVE-XXXX-NNNNN exact
  /\bCVEs?\b/i,                  // "CVE" or "CVEs" alone — unambiguous acronym
  /\b(sql.?inject|sqli|xss|cross.site.scripting|csrf|cross.site.request.forgery)\b/i,
  /\b(ssrf|server.side.request.forgery|xxe|xml.external.entity|ssti|server.side.template)\b/i,
  /\b(rce|remote.code.execut|lfi|local.file.inclus|rfi|remote.file.inclus|path.traversal|directory.traversal)\b/i,
  /\b(buffer.overflow|heap.spray|use.after.free|format.string|integer.overflow|race.condition.exploit)\b/i,
  /\b(deserialization|prototype.pollution|mass.assignment|open.redirect|clickjacking|idor|insecure.direct)\b/i,
  /\b(template.inject|command.inject|ldap.inject|xpath.inject|os.command)\b/i,
  /\b(zero.?day|0day|n-day)\b/i,

  // ── Lateral movement & post-exploitation ────────────────────────────────────
  /\b(lateral.movement|movimiento.lateral)\b/i,
  /\b(privilege.escalat|escalaci[oó]n.de.privilegios|privesc)\b/i,
  /\b(credential.theft|credential.stuffing|robo.de.credenciales|password.spray)\b/i,
  /\b(pass.the.hash|pass.the.ticket|kerberoasting|golden.ticket|silver.ticket|dcsync)\b/i,
  /\b(lsass|token.impersonat|living.off.the.land|lolbin|lolbas|fileless.malware)\b/i,
  /\b(dll.hijack|dll.sideload|process.inject|process.hollow|reflective.load|memory.inject)\b/i,
  /\b(persistence.mechanism|scheduled.task.abuse|registry.persist|wmi.abuse|com.hijack)\b/i,
  /\b(island.hopping|pivoting|tunneling|port.forward)\b/i,

  // ── Identity & access attacks ────────────────────────────────────────────────
  /\b(mfa.bypass|sim.swap|session.hijack|token.theft|oauth.misconfigur|jwt.forg)\b/i,
  /\b(active.directory.attack|domain.controller|domain.admin|kerberos.attack|ntlm.relay)\b/i,
  /\b(ldap.inject|golden.saml|saml.attack|oidc.attack|pkce.bypass)\b/i,
  /\b(iam.privilege|iam.escalat|iam.misconfigur|rbac.abuse|abac.bypass|pam.attack)\b/i,
  /\b(service.account.abuse|workload.identity.attack|managed.identity.abuse)\b/i,

  // ── Cloud-specific attacks ────────────────────────────────────────────────────
  /\b(cloud.misconfigur|s3.bucket.expos|public.s3|storage.expos)\b/i,
  /\b(container.escape|pod.breakout|kubernetes.attack|eks.attack|gke.attack|aks.attack)\b/i,
  /\b(ssrf.metadata|metadata.service.attack|imds.attack|instance.metadata)\b/i,
  /\b(lambda.inject|function.exploit|serverless.attack|api.gateway.abuse)\b/i,
  /\b(azure.ad.attack|entra.id.attack|azure.rbac.abuse|gcp.iam.abuse|cross.tenant)\b/i,
  /\b(sas.token.abuse|presigned.url.abuse|resource.policy.misconfigur)\b/i,

  // ── Network attacks ──────────────────────────────────────────────────────────
  /\b(arp.spoof|dns.poison|dns.hijack|bgp.hijack|mitm|man.in.the.middle)\b/i,
  /\b(ssl.strip|tls.downgrade|replay.attack|packet.inject|network.sniff)\b/i,
  /\b(ddos|distributed.denial|dos.attack|amplification.attack|reflection.attack)\b/i,

  // ── Supply chain & advanced threats ──────────────────────────────────────────
  /\b(supply.chain.attack|supply.chain.compromise|cadena.de.suministro.ataque)\b/i,
  /\b(watering.hole|drive.by.download|typosquatting|dependency.confusion|repo.confusion)\b/i,
  /\b(apt|advanced.persistent.threat|amenaza.persistente.avanzada)\b/i,
  /\b(c2|c&c|command.and.control|exfiltrat|data.exfil|exfiltraci[oó]n)\b/i,

  // ── Offensive tools & frameworks ────────────────────────────────────────────
  /\b(metasploit|mimikatz|bloodhound|burp.suite|nessus|shodan)\b/i,
  /\b(empire.framework|covenant.c2|sliver.c2|brute.ratel|nighthawk)\b/i,
  /\b(rubeus|impacket|crackmapexec|responder.tool|hashcat|john.the.ripper)\b/i,
  /\b(nuclei|sqlmap|hydra|medusa|aircrack|evil.winrm|psexec|wmiexec)\b/i,

  // ── Incident response & forensics ────────────────────────────────────────────
  /\b(incident.response|IR.plan|CSIRT|CERT|SOC.response)\b/i,
  /\b(digital.forensic|forense.digital|disk.forensic|memory.forensic|network.forensic)\b/i,
  /\b(containment|eradication|recovery.plan|post.incident|lección.aprendida)\b/i,
  /\b(threat.hunt|caza.de.amenazas|IOC|IOA|STIX|TAXII|CVSS|CWE|OWASP)\b/i,

  // ── Red / Blue / Purple team ──────────────────────────────────────────────────
  /\b(red.team|blue.team|purple.team|pentest|penetration.test)\b/i,
  /\b(tabletop.exercise|war.game|capture.the.flag|CTF)\b/i,
  /\b(threat.model|attack.surface|STRIDE|PASTA.model|DREAD)\b/i,

  // ── Frameworks & kill chain ───────────────────────────────────────────────────
  /\b(MITRE|ATT&CK|kill.chain|TTP|diamond.model|unified.kill.chain)\b/i,

  // ── Specialized security systems (unambiguous) ───────────────────────────────
  /\b(SIEM|EDR|XDR|SOAR|NDR|UEBA|CASB|DLP|CSPM|CNAPP|CWPP|CIEM)\b/i,
  /\b(PAM|privileged.access.management|zero.trust.architecture|microsegment)\b/i,

  // ── Training / challenge intent (EN + ES) ────────────────────────────────────
  /\b(challenge|desaf[ií]o|simulaci[oó]n|entrenamiento)\b.{0,40}\b(seguridad|cyber|attack|hack)\b/i,
  /\b(aprender|practicar|entrenar)\b.{0,60}\b(ataque(s)?|vulnerabilidad(es)?|incidente(s)?|seguridad|brecha(s)?|CVEs?|exploit)\b/i,
  /\b(quiero\s+simular|practicar\s+(un|las?|los?)|crear\s+un\s+escenario)\b.{0,60}\b(ataque|incidente|hack|vulnerabilidad(es)?|CVEs?)\b/i,
]

// ─── Weak signals ─────────────────────────────────────────────────────────────
// General terms that can appear in non-security contexts.
// Require 2+ matches OR combination with a strong signal.

const WEAK_CYBERSEC_PATTERNS: RegExp[] = [
  // Generic English terms
  /\b(security|cybersecurity|hacker|defend|defender)\b/i,
  /\b(attack|breach|intrusion|compromise|threat|exploit)\b/i,
  /\b(vulnerability|vuln|patch|hardening)\b/i,
  /\b(firewall|WAF|IDS|IPS|CISO|SOC)\b/i,
  /\b(aws|azure|gcp|kubernetes|docker|k8s|alibaba.?cloud|aliyun|oracle.?cloud|ibm.?cloud|digitalocean|linode|ovh|huawei.?cloud)\b/i,
  /\b(NIST|CIS|ISO.?27001|PCI.?DSS|SOX|HIPAA|GDPR)\b/i,
  // Generic Spanish terms — plurals included explicitly
  /\b(vulnerabilidad(es)?|brecha(s)?|incidente(s)?|ataque(s)?|amenaza(s)?)\b/i,
  /\b(hackeo|hackear|hacke[ao]|ciberataque|ciberseguridad)\b/i,
  /\b(seguridad\s+inform[aá]tica|seguridad\s+digital)\b/i,
  /\b(c[oó]digo\s+malicioso|acceso\s+no\s+autorizado)\b/i,
  /\b(credencial(es)?|contrase[nñ]a\s+robada|fuga\s+de\s+datos)\b/i,
]

// ─── Classifier ───────────────────────────────────────────────────────────────

export type PromptClassification = "cybersec" | "offtopic" | "ambiguous"

/**
 * Classify a user prompt.
 *
 * Rules (in priority order):
 * 1. OFF_TOPIC match (jailbreak, weather, sports) → "offtopic" — hard block, no LLM.
 * 2. Non-cyber context conflict (history, geography, etc.) + any cyber keyword
 *    → "ambiguous" — send to L2 intent classifier.
 * 3. 1+ STRONG signal, no conflict → "cybersec" — pass to Haiku directly.
 *    Strong signals are specific technical terms unambiguous in any context.
 * 4. 2+ WEAK signals, no conflict → "cybersec" — corroboration is enough.
 * 5. Anything else → "ambiguous" — L2 decides (fail-safe for edge cases).
 */
export function classifyCoachPrompt(prompt: string): PromptClassification {
  // 1. Hard off-topic: jailbreaks, sports, weather, entertainment
  if (OFF_TOPIC_PATTERNS.some((r) => r.test(prompt))) return "offtopic"

  const hasNonCyberContext = NON_CYBER_CONTEXT_PATTERNS.some((r) => r.test(prompt))
  const strongHits = STRONG_CYBERSEC_PATTERNS.filter((r) => r.test(prompt)).length
  const weakHits = WEAK_CYBERSEC_PATTERNS.filter((r) => r.test(prompt)).length

  // 2. Conflict: cyber keyword in clearly non-cyber context (e.g. "San Martín + sandbox")
  if (hasNonCyberContext && (strongHits > 0 || weakHits > 0)) return "ambiguous"

  // 3. Any strong signal is unambiguous enough on its own
  if (strongHits >= 1) return "cybersec"

  // 4. Two weak signals together provide enough corroboration
  if (weakHits >= 2) return "cybersec"

  // 5. Insufficient signal — L2 intent classifier will decide
  return "ambiguous"
}

// ─── Canned off-topic response ────────────────────────────────────────────────

export const OFF_TOPIC_RESPONSE = {
  message:
    "Solo puedo ayudarte con temas de ciberseguridad: incidentes recientes, vulnerabilidades, " +
    "empresas del sector, técnicas de ataque, o crear challenges de entrenamiento. " +
    "¿Sobre qué amenaza o incidente querés trabajar? Por ejemplo: ransomware, phishing, cloud misconfiguration, supply chain attacks.",
  refinedTopic: "cybersecurity incident response",
} as const
