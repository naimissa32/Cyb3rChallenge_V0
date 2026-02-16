# Estrategia Completa: Generación Automática de Challenges

## 🎯 Objetivo Principal

**Generar challenges de ciberseguridad personalizados automáticamente** basados en:
- Prompt del usuario en lenguaje natural
- Investigación de vulnerabilidades **actuales** (últimos 6-12 meses)
- Escenarios realistas y técnicamente precisos
- Formato educativo con explicaciones justificadas

---

## 🏗️ Arquitectura del Sistema

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js)                        │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Chat UI Component (create-challenge page)            │   │
│  │  - Conversación interactiva                          │   │
│  │  - Progress indicators                               │   │
│  │  - Preview del challenge generado                    │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ HTTP/WebSocket
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              BACKEND API (Next.js API Routes)                │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  POST /api/challenges/generate                        │   │
│  │  - Recibe parámetros del chat                         │   │
│  │  - Inicia proceso asíncrono                           │   │
│  │  - Retorna sessionId para polling                     │   │
│  └──────────────────────────────────────────────────────┘   │
│                            │                                   │
│                            ▼                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Chat Orchestrator Service                            │   │
│  │  - Gestiona estado de conversación                    │   │
│  │  - Valida parámetros                                  │   │
│  │  - Coordina agentes                                   │   │
│  └──────────────────────────────────────────────────────┘   │
│                            │                                   │
│         ┌──────────────────┴──────────────────┐              │
│         │                                      │              │
│         ▼                                      ▼              │
│  ┌──────────────────┐              ┌──────────────────┐    │
│  │ Research Agent    │              │ AI/LLM Specialist │    │
│  │ Service           │              │ Service           │    │
│  │                   │              │                   │    │
│  │ - CVE APIs        │              │ - OpenAI API      │    │
│  │ - RSS Feeds       │──────────────▶│ - Anthropic API   │    │
│  │ - Security APIs   │  Research     │ - Prompt Eng.     │    │
│  │ - Processing      │  Data         │ - RAG             │    │
│  │   Agents          │               │ - Response Parse  │    │
│  │ - Caching         │               │                   │    │
│  └──────────────────┘              └──────────────────┘    │
│         │                                      │              │
│         └──────────────────┬──────────────────┘              │
│                            │                                   │
│                            ▼                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Challenge Parser & Validator                         │   │
│  │  - Parse JSON/Markdown del LLM                        │   │
│  │  - Validar con Zod schemas                            │   │
│  │  - Estructurar datos                                  │   │
│  └──────────────────────────────────────────────────────┘   │
│                            │                                   │
│                            ▼                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Database Service (Prisma + Supabase)                 │   │
│  │  - Guardar challenge                                  │   │
│  │  - Guardar questions, options                         │   │
│  │  - Guardar research sources                           │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
                            │
┌─────────────────────────────────────────────────────────────┐
│              EXTERNAL SERVICES                                │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ NVD API      │  │ OpenAI API   │  │ Anthropic API │      │
│  │ CVE Database │  │ GPT-4        │  │ Claude 3     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ CISA KEV     │  │ OWASP        │  │ Security     │      │
│  │ Database     │  │ Top 10      │  │ Blogs        │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Flujo Completo Paso a Paso

### **FASE 1: Conversación con el Usuario** (Chat Orchestrator)

#### Paso 1.1: Inicio de Conversación
```
Usuario: "Quiero crear un challenge sobre AWS IAM y Okta"

Chat Orchestrator:
  ✅ Recibe mensaje
  ✅ Extrae keywords: ["AWS", "IAM", "Okta"]
  ✅ Identifica servicios: ["AWS", "Okta"]
  ✅ Guarda en ConversationState
```

**Estado Interno**:
```typescript
{
  stage: 'topic',
  collected: {
    topic: "AWS IAM y Okta",
    services: ["AWS", "Okta"],
    keywords: ["IAM", "Okta", "AWS", "authentication", "SSO"]
  }
}
```

#### Paso 1.2: Preguntas de Clarificación
```
Chat Orchestrator pregunta:
  "¿Qué aspecto específico te interesa más?
  
  A) Configuración y troubleshooting técnico
  B) Vulnerabilidades y incident response
  C) Best practices y hardening
  D) Déjame sugerirte basado en vulnerabilidades recientes"

Usuario: "B"

Chat Orchestrator:
  ✅ Actualiza: focus = "vulnerabilities"
  ✅ Siguiente pregunta...
```

#### Paso 1.3: Recopilación Completa
```
Chat Orchestrator recopila:
  ✅ Topic: "AWS IAM + Okta"
  ✅ Focus: "vulnerabilities"
  ✅ Audience: "mid-level" (inferido o preguntado)
  ✅ Question Count: 5 (default)
  ✅ Include CLI: true (preguntado)
  ✅ War Room Mode: true (preguntado)
```

#### Paso 1.4: Confirmación
```
Chat Orchestrator:
  "Perfecto. Voy a generar un challenge con:
  - Tema: AWS IAM y Okta
  - Enfoque: Vulnerabilidades recientes
  - 5 preguntas (incluyendo comandos CLI)
  - Modo War Room activado
  
  ¿Procedo con la generación?"

Usuario: "Sí"

Chat Orchestrator:
  ✅ Cambia stage a "generating"
  ✅ Crea GenerationSession en DB
  ✅ Llama a Research Agent
```

---

### **FASE 2: Investigación de Vulnerabilidades** (Research Agent)

#### Paso 2.1: Construcción de Query de Investigación

**Input del Chat Orchestrator**:
```typescript
{
  topic: "AWS IAM + Okta",
  services: ["AWS", "Okta"],
  keywords: ["IAM", "Okta", "SSO", "federation"],
  focus: "vulnerabilities",
  timeRange: "last 12 months",
  maxResults: 20
}
```

**Research Agent procesa**:
```typescript
// 1. Construye queries de búsqueda
const queries = [
  "Okta AWS IAM vulnerabilities 2024",
  "Okta session replay CVE",
  "AWS IAM privilege escalation",
  "Okta SSO security issues"
];

// 2. Identifica fuentes prioritarias
const sources = [
  { type: "cve", priority: 1 },      // NVD API
  { type: "advisory", priority: 2 },  // CISA KEV
  { type: "blog", priority: 3 },      // Security blogs
  { type: "owasp", priority: 4 }      // OWASP Top 10
];
```

#### Paso 2.2: Consulta a NVD API (CVE Database)

**Endpoint**: `https://services.nvd.nist.gov/rest/json/cves/2.0`

**Query Ejemplo**:
```typescript
async function queryNVD(keywords: string[], dateRange: DateRange) {
  const params = new URLSearchParams({
    keywordSearch: keywords.join(' OR '),  // "Okta OR AWS OR IAM"
    pubStartDate: dateRange.start,          // "2024-01-01T00:00:00.000"
    pubEndDate: dateRange.end,              // "2025-02-15T00:00:00.000"
    resultsPerPage: "20",
    startIndex: "0"
  });

  const response = await fetch(
    `https://services.nvd.nist.gov/rest/json/cves/2.0?${params}`,
    {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Cyb3rChallenge/1.0'
      }
    }
  );

  const data = await response.json();
  
  return data.vulnerabilities.map(vuln => ({
    cve: vuln.cve.id,                                    // "CVE-2024-12345"
    title: vuln.cve.descriptions[0].value,               // "Okta session token reuse..."
    severity: vuln.cve.metrics?.cvssMetricV31?.[0]?.cvssData.baseSeverity,  // "HIGH"
    cvssScore: vuln.cve.metrics?.cvssMetricV31?.[0]?.cvssData.baseScore,     // 8.5
    published: vuln.cve.published,                       // "2024-06-15T..."
    references: vuln.cve.references.map(r => r.url),     // ["https://..."]
    description: vuln.cve.descriptions[0].value
  }));
}
```

**Resultado Ejemplo**:
```json
[
  {
    "cve": "CVE-2024-21887",
    "title": "Okta session token reuse vulnerability",
    "severity": "HIGH",
    "cvssScore": 8.5,
    "published": "2024-06-15T10:00:00Z",
    "references": [
      "https://www.okta.com/security-advisories/okta-security-advisory-2024-06-15/",
      "https://nvd.nist.gov/vuln/detail/CVE-2024-21887"
    ],
    "description": "Okta allows session tokens to be reused after expiration..."
  }
]
```

#### Paso 2.3: Consulta a CISA KEV (Known Exploited Vulnerabilities)

**Endpoint**: `https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json`

**Query**:
```typescript
async function queryCISAKEV() {
  const response = await fetch(
    'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'
  );
  
  const data = await response.json();
  
  // Filtrar por keywords
  return data.vulnerabilities
    .filter(v => 
      v.vulnerabilityName.toLowerCase().includes('okta') ||
      v.vulnerabilityName.toLowerCase().includes('aws') ||
      v.vulnerabilityName.toLowerCase().includes('iam')
    )
    .map(v => ({
      cve: v.cveID,
      title: v.vulnerabilityName,
      dateAdded: v.dateAdded,
      requiredAction: v.requiredAction,
      vendor: v.vendorProject,
      product: v.product
    }));
}
```

#### Paso 2.4: Consulta a RSS Feeds de Security Blogs

**Estrategia Optimizada**: En lugar de web scraping (lento y frágil), utilizamos RSS feeds que son:
- ✅ **Rápidos**: RSS es ligero, parseo simple (~1-2s por feed)
- ✅ **Eficientes**: Solo metadata, no HTML completo
- ✅ **Estándar**: Todos los blogs tienen RSS
- ✅ **Mantenible**: Estructura estable
- ✅ **Legal**: RSS está diseñado para ser consumido

**Fuentes Prioritarias**:
1. **CISA Alerts RSS**: `https://www.cisa.gov/news-events/cybersecurity-advisories/feed`
2. **SecurityWeek RSS**: `https://www.securityweek.com/rss.xml`
3. **ThreatPost RSS**: `https://threatpost.com/feed/`
4. **Krebs on Security RSS**: `https://krebsonsecurity.com/feed/`
5. **Bleeping Computer RSS**: `https://www.bleepingcomputer.com/feed/`

**Implementación con RSS Parser**:
```typescript
import { parseString } from 'xml2js';

interface RSSFeedSource {
  name: string
  url: string
  enabled: boolean
}

const RSS_FEEDS: RSSFeedSource[] = [
  { name: 'CISA Alerts', url: 'https://www.cisa.gov/news-events/cybersecurity-advisories/feed', enabled: true },
  { name: 'SecurityWeek', url: 'https://www.securityweek.com/rss.xml', enabled: true },
  { name: 'ThreatPost', url: 'https://threatpost.com/feed/', enabled: true },
  { name: 'Krebs on Security', url: 'https://krebsonsecurity.com/feed/', enabled: true },
  { name: 'Bleeping Computer', url: 'https://www.bleepingcomputer.com/feed/', enabled: true },
]

async function queryRSSFeeds(query: ResearchQuery): Promise<ResearchResult[]> {
  const results: ResearchResult[] = []
  
  // Ejecutar todas las consultas RSS en paralelo
  const feedPromises = RSS_FEEDS
    .filter(feed => feed.enabled)
    .map(feed => fetchFeed(feed, query))
  
  const feedResults = await Promise.allSettled(feedPromises)
  
  // Procesar resultados exitosos
  for (const result of feedResults) {
    if (result.status === 'fulfilled' && result.value) {
      const feed = result.value
      
      // Filtrar por keywords y relevancia
      for (const item of feed.items) {
        const relevance = calculateRelevance(item, query)
        if (relevance > 0.3) { // Threshold mínimo
          results.push({
            source: feed.title,
            title: item.title,
            summary: item.description || item.content || '',
            date: item.pubDate || new Date().toISOString(),
            type: 'incident',
            relevance,
            keyFacts: extractKeyFacts(item.description || ''),
            cves: extractCVEs(item.description || ''),
          })
        }
      }
    }
  }
  
  // Ordenar por relevancia y fecha
  results.sort((a, b) => {
    if (b.relevance !== a.relevance) return b.relevance - a.relevance
    return new Date(b.date).getTime() - new Date(a.date).getTime()
  })
  
  // Limitar resultados
  return results.slice(0, query.maxResults || 20)
}

async function fetchFeed(source: RSSFeedSource, query: ResearchQuery): Promise<RSSFeed | null> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 10000) // 10s timeout
  
  try {
    const response = await fetch(source.url, {
      headers: {
        'Accept': 'application/rss+xml, application/xml, text/xml',
        'User-Agent': 'Cyb3rChallenge/1.0',
      },
      signal: controller.signal,
    })
    
    clearTimeout(timeoutId)
    
    if (!response.ok) {
      console.warn(`Feed fetch error for ${source.name}: ${response.status} ${response.statusText}`)
      return null
    }
    
    const xml = await response.text()
    return parseFeedXML(xml)
  } catch (error) {
    clearTimeout(timeoutId)
    if (error instanceof Error && error.name === 'AbortError') {
      console.warn(`Feed timeout: ${source.name}`)
    } else {
      console.error(`Error fetching feed ${source.name}:`, error)
    }
    return null // Degradación graceful: si un feed falla, continuar con los demás
  }
}
```

**Ventajas sobre Web Scraping**:
- ⚡ **3x más rápido**: ~4-6s total vs ~15-30s de scraping
- 💾 **Menor consumo**: Solo metadata, no HTML completo
- 🔒 **Más confiable**: RSS es estándar, estructura estable
- ⚖️ **Legal y ético**: RSS está diseñado para consumo automático

#### Paso 2.5: Agregación y Procesamiento con Processing Agents

**Research Agent agrega todos los resultados y los procesa con agents especializados**:

**Estructura Real Implementada** (`ValidatedInformation`):
```typescript
interface ValidatedInformation {
  vulnerabilities: VulnerabilityInfo[]      // CVEs procesados y enriquecidos
  incidents: SecurityIncident[]              // Incidentes de seguridad
  attackStructure: AttackStructure          // Análisis de estructura de ataque (MITRE ATT&CK)
  resolution: ResolutionInfo                // Parches, mitigaciones, workarounds
  context: EnrichedContext                  // Contexto enriquecido (root cause, impact)
  sources: string[]                         // URLs de todas las fuentes
}
```

**Flujo de Procesamiento**:
```typescript
async function performResearch(query: ResearchQuery): Promise<CompleteResearchResult> {
  // 1. Ejecutar todas las consultas en paralelo (con Promise.allSettled para resiliencia)
  const [cves, exploited, githubCves, mitreTechniques, rssResults] = await Promise.allSettled([
    queryNVD(query),
    queryCISAKEV(query),
    queryGitHubAdvisories(query),
    queryMITREAttack(query),
    queryRSSFeeds(query),
  ])
  
  // 2. Procesar resultados (manejar fallos gracefulmente)
  const allCVEs: CVE[] = []
  if (cves.status === 'fulfilled') {
    allCVEs.push(...cves.value)
  }
  
  // Enriquecer CVEs con información de explotación
  if (exploited.status === 'fulfilled') {
    const exploitedCVEs = exploited.value.map(v => v.cve)
    for (const cve of allCVEs) {
      if (exploitedCVEs.includes(cve.cve)) {
        cve.exploitability = 'exploited'
      }
    }
  }
  
  // 3. Extraer incidentes de RSS results
  const incidents: SecurityIncident[] = rssResults.status === 'fulfilled'
    ? rssResults.value
        .filter(r => r.type === 'incident')
        .map((r, index) => ({
          id: `incident-${index}-${Date.now()}`,
          title: r.title,
          summary: r.summary,
          date: r.date,
          affectedOrganizations: extractOrganizations(r.summary),
          attackType: extractAttackTypes(r.summary),
          impact: r.summary.substring(0, 200),
          source: r.source,
          references: r.cves ? r.cves.map(cve => `https://nvd.nist.gov/vuln/detail/${cve}`) : [],
        }))
    : []
  
  // 4. Limitar CVEs por relevancia (CVSS score + recency)
  const sortedCVEs = allCVEs
    .sort((a, b) => {
      if (b.cvssScore !== a.cvssScore) return b.cvssScore - a.cvssScore
      return new Date(b.published).getTime() - new Date(a.published).getTime()
    })
    .slice(0, query.maxResults || 20)
  
  // 5. Convertir a VulnerabilityInfo
  const rawVulnerabilities: VulnerabilityInfo[] = sortedCVEs.map(cve => ({
    cve: cve.cve,
    title: cve.title,
    severity: cve.severity,
    cvssScore: cve.cvssScore,
    affectedSystems: cve.affectedSystems,
    attackVectors: cve.attackVectors,
    description: cve.description,
    published: cve.published,
    references: cve.references,
    exploitability: cve.exploitability,
  }))
  
  // 6. Procesar con Processing Agents (enriquecimiento inteligente)
  const combinedText = [
    ...sortedCVEs.map(c => `${c.title}. ${c.description}`),
    ...incidents.map(i => `${i.title}. ${i.summary}`),
  ].join(' ')
  
  let validated: ValidatedInformation | null = null
  
  try {
    // Agent 1: Vulnerability Extractor (extrae vulnerabilidades adicionales del texto)
    const extractedVulnerabilities = await extractVulnerabilities(combinedText)
    const vulnerabilities = extractedVulnerabilities.length > 0
      ? extractedVulnerabilities
      : rawVulnerabilities
    
    // Agent 2: Attack Structure Analyzer (analiza estructura de ataque MITRE ATT&CK)
    const primaryVuln = vulnerabilities[0]
    const attackStructure = await analyzeAttackStructure(
      combinedText,
      primaryVuln ? { attackVectors: primaryVuln.attackVectors } : undefined
    )
    
    // Agent 3: Resolution Extractor (extrae parches, mitigaciones, workarounds)
    const resolution = await extractResolution(combinedText)
    
    // Agent 4: Context Enricher (enriquece contexto: root cause, impact, etc.)
    const context = await enrichContext(
      combinedText,
      primaryVuln,
      attackStructure
    )
    
    // Agent 5: Information Validator (valida y estructura toda la información)
    validated = await validateInformation(
      vulnerabilities,
      attackStructure,
      resolution,
      context,
      allSources
    )
  } catch (error) {
    // Si processing agents fallan, usar datos raw (degradación graceful)
    console.warn('Processing agents failed, using raw data:', error)
    validated = {
      vulnerabilities: rawVulnerabilities,
      incidents,
      attackStructure: null,
      resolution: null,
      context: null,
      sources: allSources,
    }
  }
  
  return {
    query,
    results: rssResults.status === 'fulfilled' ? rssResults.value : [],
    vulnerabilities: validated.vulnerabilities,
    incidents,
    validated,
    metadata: {
      queriedAt: new Date().toISOString(),
      sourcesCount: allSources.length,
      cacheHit: false,
      processingTimeMs: Date.now() - startTime,
    },
  }
}
```

**Processing Agents (Enriquecimiento Inteligente)**:

1. **Vulnerability Extractor**: Extrae vulnerabilidades adicionales del texto combinado
2. **Attack Structure Analyzer**: Analiza estructura de ataque usando MITRE ATT&CK
3. **Resolution Extractor**: Extrae parches, mitigaciones y workarounds
4. **Context Enricher**: Enriquece contexto con root cause, impact, etc.
5. **Information Validator**: Valida y estructura toda la información final

**Ventajas del Enfoque con Processing Agents**:
- ✅ **Información más rica**: No solo CVEs, sino estructura de ataque completa
- ✅ **Contexto enriquecido**: Root cause, impact, mitigaciones
- ✅ **Resiliente**: Si agents fallan, usa datos raw
- ✅ **Escalable**: Fácil agregar nuevos agents

#### Paso 2.6: Caching de Resultados (Con Fallback a Memoria)

**Estrategia de Cache Robusta**: Sistema de cache de dos niveles (Supabase + Memoria)

**Implementación**:
```typescript
async function getCachedResearch(query: ResearchQuery): Promise<CompleteResearchResult | null> {
  const cacheKey = generateCacheKey(query) // Hash SHA256 del query
  
  // Nivel 1: Intentar Supabase (persistente)
  if (process.env.DATABASE_URL) {
    try {
      const cached = await prisma.researchCache.findUnique({
        where: { cacheKey },
      })
      
      if (cached && !isExpired(cached.expiresAt)) {
        const data = JSON.parse(cached.data) as CompleteResearchResult
        return data
      }
      
      // Si expiró, eliminar
      if (cached && isExpired(cached.expiresAt)) {
        await prisma.researchCache.delete({ where: { cacheKey } })
      }
    } catch (error) {
      // Si Supabase falla, continuar con memoria (degradación graceful)
      console.warn('Supabase cache unavailable, using memory cache:', error)
    }
  }
  
  // Nivel 2: Fallback a memoria (para MVP o cuando Supabase no está disponible)
  const cached = memoryCache.get(cacheKey)
  if (cached && !isExpired(new Date(cached.expiresAt))) {
    return cached.data
  }
  
  // Si expiró, eliminar
  if (cached && isExpired(new Date(cached.expiresAt))) {
    memoryCache.delete(cacheKey)
  }
  
  return null
}

async function cacheResearch(query: ResearchQuery, result: CompleteResearchResult): Promise<void> {
  const cacheKey = generateCacheKey(query)
  const expiresAt = new Date(Date.now() + CACHE_TTL_MS) // 24 horas
  
  // Nivel 1: Intentar Supabase
  if (process.env.DATABASE_URL) {
    try {
      await prisma.researchCache.upsert({
        where: { cacheKey },
        create: {
          cacheKey,
          data: JSON.stringify(result),
          expiresAt,
        },
        update: {
          data: JSON.stringify(result),
          expiresAt,
        },
      })
      return // Éxito, no necesitamos memoria
    } catch (error) {
      console.warn('Supabase cache unavailable, using memory cache:', error)
    }
  }
  
  // Nivel 2: Fallback a memoria
  memoryCache.set(cacheKey, {
    data: result,
    expiresAt: expiresAt.getTime(),
  })
  
  // Limpiar cache viejo (mantener solo últimos 100 entries)
  if (memoryCache.size > 100) {
    const entries = Array.from(memoryCache.entries())
    entries.sort((a, b) => b[1].expiresAt - a[1].expiresAt)
    const toKeep = entries.slice(0, 100)
    memoryCache.clear()
    toKeep.forEach(([key, value]) => memoryCache.set(key, value))
  }
}
```

**Características**:
- ✅ **Dos niveles**: Supabase (persistente) + Memoria (temporal)
- ✅ **Resiliente**: Si Supabase falla, usa memoria
- ✅ **TTL configurable**: 24 horas por defecto
- ✅ **Auto-limpieza**: Elimina entradas expiradas
- ✅ **Límite de memoria**: Mantiene solo últimos 100 entries en memoria

#### Paso 2.7: Retorno al Chat Orchestrator

**Research Agent retorna** (`CompleteResearchResult`):
```typescript
{
  query: ResearchQuery,                    // Query original
  results: ResearchResult[],               // Resultados raw de RSS feeds
  vulnerabilities: VulnerabilityInfo[],    // CVEs procesados y enriquecidos
  incidents: SecurityIncident[],           // Incidentes de seguridad
  validated: ValidatedInformation,        // Información validada y enriquecida
  metadata: {
    queriedAt: "2025-02-15T10:30:00Z",
    sourcesCount: 15,
    cacheHit: false,
    processingTimeMs: 8500
  }
}
```

**Estructura de `ValidatedInformation`**:
```typescript
{
  vulnerabilities: [
    {
      cve: "CVE-2024-21887",
      title: "Okta session token reuse vulnerability",
      severity: "HIGH",
      cvssScore: 8.5,
      affectedSystems: ["Okta SSO", "AWS IAM"],
      attackVectors: ["Session replay", "Token reuse"],
      exploitability: "exploited",
      // ...
    }
  ],
  incidents: [
    {
      id: "incident-1-...",
      title: "Okta Session Replay Attack",
      summary: "...",
      date: "2024-06-15",
      // ...
    }
  ],
  attackStructure: {
    initialAccess: "Session token replay",
    mitreTechniques: ["T1078", "T1550"],
    attackChain: [...],
    impact: ["Unauthorized access", "Data exfiltration"]
  },
  resolution: {
    patches: [...],
    mitigations: [...],
    workarounds: [...]
  },
  context: {
    rootCause: "...",
    attackMechanism: "...",
    businessImpact: "...",
    technicalImpact: "..."
  },
  sources: ["https://nvd.nist.gov/...", "https://cisa.gov/..."]
}
```

---

### **FASE 3: Generación con IA** (AI/LLM Specialist)

#### Paso 3.1: Construcción del Prompt Enriquecido

**AI/LLM Specialist recibe**:
```typescript
{
  userParams: {
    topic: "AWS IAM + Okta",
    focus: "vulnerabilities",
    audience: "mid-level",
    questionCount: 5,
    includeCommands: true,
    warRoomMode: true
  },
  researchData: { /* del Research Agent */ }
}
```

**Construcción del Prompt** (retorna string completo, no objeto):
```typescript
function buildChallengePrompt(
  userParams: UserParams,
  researchData: ValidatedInformation
): string {
  // Construir secciones del prompt
  const systemPrompt = buildSystemPrompt()
  const contextSection = buildContextSection(researchData)
  const userRequestSection = buildUserRequestSection(userParams)
  const instructionsSection = buildInstructionsSection(userParams)
  const examplesSection = buildExamplesSection()
  
  // Retornar prompt completo como string
  return `${systemPrompt}

${contextSection}

${userRequestSection}

${instructionsSection}

${examplesSection}`
}

function buildContextSection(researchData: ValidatedInformation): string {
  const sections: string[] = []
  
  // CVEs
  if (researchData.vulnerabilities.length > 0) {
    sections.push(`## Critical CVEs Found:
${researchData.vulnerabilities.slice(0, 5).map(v => `
- **${v.cve}** (${v.severity}, CVSS ${v.cvssScore}): ${v.title}
  Published: ${v.published}
  Description: ${v.description.substring(0, 200)}...
  Affected Systems: ${v.affectedSystems.join(', ')}
  Attack Vectors: ${v.attackVectors.join(', ')}
  Exploitability: ${v.exploitability}
  References: ${v.references.slice(0, 3).join(', ')}
`).join('\n')}`)
  }
  
  // Attack Structure (de Processing Agent)
  if (researchData.attackStructure) {
    const as = researchData.attackStructure
    sections.push(`## Attack Structure Analysis:
- Initial Access: ${as.initialAccess}
- MITRE ATT&CK Techniques: ${as.mitreTechniques.slice(0, 5).join(', ')}
- Attack Chain: ${as.attackChain.length} steps identified
- Impact: ${as.impact.join(', ')}`)
  }
  
  // Resolution (de Processing Agent)
  if (researchData.resolution) {
    const res = researchData.resolution
    if (res.patches.length > 0) {
      sections.push(`## Available Patches:
${res.patches.slice(0, 3).map(p => `
- ${p.vendor} ${p.product} ${p.version} (${p.releaseDate})
  ${p.description.substring(0, 150)}...
`).join('\n')}`)
    }
    if (res.mitigations.length > 0) {
      sections.push(`## Mitigations:
${res.mitigations.slice(0, 3).map(m => `
- ${m.type}: ${m.description.substring(0, 150)}...
  Effectiveness: ${m.effectiveness}
`).join('\n')}`)
    }
  }
  
  // Context (de Processing Agent)
  if (researchData.context) {
    const ctx = researchData.context
    sections.push(`## Context Analysis:
- Root Cause: ${ctx.rootCause.substring(0, 200)}...
- Attack Mechanism: ${ctx.attackMechanism.substring(0, 200)}...
- Business Impact: ${ctx.businessImpact.substring(0, 150)}...
- Technical Impact: ${ctx.technicalImpact.substring(0, 150)}...`)
  }
  
  return sections.join('\n\n')
}
```

**Nota**: El prompt builder retorna un **string completo**, no un objeto `{system, user}`. El string incluye todas las secciones concatenadas.

#### Paso 3.2: Llamada a LLM (OpenAI GPT-4 o Anthropic Claude)

**Implementación con OpenAI**:
```typescript
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function generateChallenge(prompt: Prompt) {
  const response = await openai.chat.completions.create({
    model: "gpt-4-turbo-preview",  // o "gpt-4o" para mejor rendimiento
    messages: [
      { role: "system", content: prompt.system },
      { role: "user", content: prompt.user }
    ],
    response_format: { type: "json_object" },  // Forzar JSON
    temperature: 0.7,  // Balance entre creatividad y precisión
    max_tokens: 4000
  });
  
  return response.choices[0].message.content;
}
```

**Implementación con Anthropic Claude**:
```typescript
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

async function generateChallenge(prompt: Prompt) {
  const response = await anthropic.messages.create({
    model: "claude-3-5-sonnet-20241022",  // o "claude-3-opus" para mejor calidad
    max_tokens: 4000,
    temperature: 0.7,
    system: prompt.system,
    messages: [
      { role: "user", content: prompt.user }
    ]
  });
  
  return response.content[0].text;
}
```

#### Paso 3.3: Parsing y Validación de Respuesta

**Parsing del JSON**:
```typescript
import { z } from 'zod';

const ChallengeSchema = z.object({
  title: z.string().min(10).max(200),
  scenario: z.string().min(200).max(2000),
  questions: z.array(
    z.object({
      type: z.enum(['multiple-choice', 'open-ended']),
      text: z.string().min(20),
      options: z.array(z.string()).optional(),
      correctAnswer: z.union([z.number(), z.string()]),
      explanation: z.string().min(50),
      sources: z.array(z.string().url())
    })
  ).min(3).max(10),
  researchSources: z.array(
    z.object({
      cve: z.string().optional(),
      incident: z.string().optional(),
      url: z.string().url()
    })
  )
});

async function parseAndValidateChallenge(llmResponse: string) {
  try {
    // Intentar parsear JSON
    const json = JSON.parse(llmResponse);
    
    // Validar con Zod
    const validated = ChallengeSchema.parse(json);
    
    return {
      success: true,
      challenge: validated
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: 'Validation failed',
        details: error.errors
      };
    } else {
      return {
        success: false,
        error: 'JSON parsing failed',
        details: error.message
      };
    }
  }
}
```

**Retry con Prompt Ajustado**:
```typescript
async function generateWithRetry(prompt: Prompt, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const llmResponse = await generateChallenge(prompt);
      const parsed = await parseAndValidateChallenge(llmResponse);
      
      if (parsed.success) {
        return parsed;
      }
      
      // Si falla validación, ajustar prompt
      if (attempt < maxRetries) {
        prompt.user += `\n\nIMPORTANT: Previous attempt failed validation: ${parsed.details}. Please ensure the JSON structure matches exactly.`;
      }
    } catch (error) {
      if (attempt === maxRetries) {
        throw error;
      }
      // Exponential backoff
      await delay(Math.pow(2, attempt) * 1000);
    }
  }
  
  throw new Error('Failed to generate valid challenge after retries');
}
```

#### Paso 3.4: Retorno al Chat Orchestrator

**AI/LLM Specialist retorna**:
```typescript
{
  success: true,
  challenge: {
    title: "AWS IAM Privilege Escalation via Okta Session Replay",
    scenario: "Acme Corp utiliza Okta como SSO para acceso a sus cuentas de AWS...",
    questions: [
      {
        type: "multiple-choice",
        text: "¿Qué vulnerabilidad en Okta podría permitir acceso indebido a AWS?",
        options: [
          "Phishing de credenciales",
          "Reutilización de tokens de sesión (session replay)",
          "Inyección SQL",
          "Desbordamiento de búfer"
        ],
        correctAnswer: 1,
        explanation: "La reutilización de tokens de sesión (CVE-2024-21887) es la más relevante...",
        sources: ["https://nvd.nist.gov/vuln/detail/CVE-2024-21887"]
      },
      // ... más preguntas
    ],
    researchSources: [
      { cve: "CVE-2024-21887", url: "https://..." },
      { incident: "Okta Session Replay Attack", url: "https://..." }
    ]
  },
  metadata: {
    model: "gpt-4-turbo-preview",
    tokensUsed: 3500,
    generationTime: 12.5
  }
}
```

---

### **FASE 4: Almacenamiento y Preview** (Database Specialist)

#### Paso 4.1: Guardar en Base de Datos

**Usando Prisma**:
```typescript
import prisma from '@/lib/db/client';

async function saveChallenge(challenge: Challenge, userId: string, researchData: ResearchData) {
  // Crear challenge principal
  const savedChallenge = await prisma.challenge.create({
    data: {
      title: challenge.title,
      scenario: challenge.scenario,
      creatorId: userId,
      status: 'preview',  // Pendiente de aprobación del usuario
      sources: JSON.stringify(challenge.researchSources)
    }
  });
  
  // Crear questions
  for (const question of challenge.questions) {
    const savedQuestion = await prisma.question.create({
      data: {
        challengeId: savedChallenge.id,
        text: question.text,
        type: question.type,
        correctAnswer: String(question.correctAnswer),
        explanation: question.explanation
      }
    });
    
    // Si es multiple-choice, crear options
    if (question.type === 'multiple-choice' && question.options) {
      for (let i = 0; i < question.options.length; i++) {
        await prisma.option.create({
          data: {
            questionId: savedQuestion.id,
            text: question.options[i],
            isCorrect: i === question.correctAnswer
          }
        });
      }
    }
  }
  
  return savedChallenge;
}
```

#### Paso 4.2: Retorno al Frontend

**API Response**:
```typescript
{
  success: true,
  challengeId: "clx123abc...",
  challenge: {
    id: "clx123abc...",
    title: "AWS IAM Privilege Escalation via Okta Session Replay",
    scenario: "...",
    questions: [...],
    status: "preview"
  },
  message: "Challenge generated successfully. Please review and approve."
}
```

---

## 🛠️ Implementación Técnica Detallada

### **Estructura de Archivos**

```
app/
├── api/
│   └── challenges/
│       └── generate/
│           ├── route.ts              # POST /api/challenges/generate
│           └── [sessionId]/
│               ├── route.ts           # GET /api/challenges/generate/[sessionId]
│               └── regenerate/
│                   └── route.ts      # POST /api/challenges/generate/[sessionId]/regenerate
│
lib/
├── services/
│   ├── chat-orchestrator.ts          # Chat Orchestrator Service
│   ├── research-agent.ts             # Research Agent Service
│   ├── ai-llm-specialist.ts          # AI/LLM Specialist Service
│   └── challenge-parser.ts           # Parser & Validator
│
├── research/
│   ├── nvd-api.ts                    # NVD API client
│   ├── cisa-kev.ts                   # CISA KEV client
│   ├── github-advisories.ts          # GitHub Security Advisories
│   ├── mitre-attack.ts               # MITRE ATT&CK API
│   ├── rss-feeds.ts                  # RSS feeds parser
│   ├── cache.ts                      # Research cache (Supabase + Memory)
│   └── agents/                       # Processing agents
│       ├── vulnerability-extractor.ts
│       ├── attack-structure-analyzer.ts
│       ├── resolution-extractor.ts
│       ├── context-enricher.ts
│       └── information-validator.ts
│
├── llm/
│   ├── openai-client.ts              # OpenAI integration
│   ├── anthropic-client.ts           # Anthropic integration
│   ├── prompt-builder.ts             # Prompt construction (retorna string)
│   └── response-parser.ts            # JSON parsing & validation (con retry)
│
└── utils/
    └── logger.ts                     # Sistema de logging estructurado
```

### **Variables de Entorno**

```env
# LLM APIs
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...

# Database (Supabase)
DATABASE_URL=postgresql://...
NEXT_PUBLIC_SUPABASE_URL=https://...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...

# Cache
REDIS_URL=redis://... (opcional, usar Supabase si no hay Redis)

# Rate Limiting
RESEARCH_RATE_LIMIT=100  # requests per hour
LLM_RATE_LIMIT=50       # requests per hour
```

### **Dependencias Necesarias**

```json
{
  "dependencies": {
    "@anthropic-ai/sdk": "^0.24.0",
    "openai": "^4.28.0",
    "cheerio": "^1.0.0",
    "zod": "^3.22.0",
    "@prisma/client": "^5.19.0",
    "@supabase/supabase-js": "^2.39.0"
  }
}
```

---

## 📊 Resumen de Agentes y Responsabilidades

| Agente | Responsabilidad | Skills | Tools |
|--------|----------------|--------|-------|
| **Chat Orchestrator** | Guiar conversación, recopilar parámetros, coordinar agentes | Conversational UI, State Management | send_message, get_user_input, trigger_research, trigger_llm |
| **Research Agent** | Investigar vulnerabilidades actuales | Vulnerability Research, Web Scraping, API Integration | query_nvd, query_cisa, scrape_blogs, cache_research |
| **AI/LLM Specialist** | Generar challenge con IA | Prompt Engineering, RAG, Response Parsing | call_openai, call_anthropic, build_prompt, parse_response |
| **Database Specialist** | Almacenar challenge | Database Schema, Prisma, Supabase | save_challenge, save_questions, save_research |

---

## 🎯 Estado de Implementación

1. ✅ **Estructura de archivos** (lib/services, lib/research, lib/llm, lib/utils)
2. ✅ **Research Agent** (NVD API, CISA KEV, GitHub Advisories, MITRE ATT&CK, RSS Feeds)
3. ✅ **Processing Agents** (5 agents especializados: Vulnerability Extractor, Attack Structure Analyzer, Resolution Extractor, Context Enricher, Information Validator)
4. ✅ **AI/LLM Specialist** (OpenAI/Anthropic con fallback automático, prompt building, response parsing con retry)
5. ✅ **Chat Orchestrator** (conversación guiada, state management, progress tracking)
6. ✅ **API Routes** (POST /api/conversation, POST /api/challenges/generate, GET /api/challenges/generate/[sessionId], GET /api/logs/[sessionId])
7. ✅ **Integración Frontend** (chat UI, progress indicators, polling)
8. ✅ **Sistema de Logging** (estructurado con categorías, niveles, y medición de tiempo)
9. ✅ **Error Handling** (degradación graceful, fallbacks, Promise.allSettled)
10. ✅ **Caching** (Supabase + memoria con fallback automático)
11. ✅ **Testing** (unit tests, integration tests, backend validation script)

---

## 📝 Notas de Actualización

**Última actualización**: 2025-02-16

**Cambios principales desde versión inicial**:
- ✅ Reemplazado web scraping con RSS feeds (más rápido: ~4-6s vs ~15-30s)
- ✅ Agregados Processing Agents para enriquecimiento inteligente de datos
- ✅ Implementado sistema de logging estructurado con categorías y niveles
- ✅ Agregado error handling robusto con degradación graceful
- ✅ Cache de dos niveles (Supabase persistente + memoria temporal)
- ✅ Documentado flujo conversacional (`/api/conversation`) y directo (`/api/challenges/generate`)
- ✅ Actualizada estructura de datos (`ValidatedInformation` con processing agents)
- ✅ Documentado sistema de fallback entre LLM providers (OpenAI ↔ Anthropic)

**Este documento refleja la implementación actual del sistema de generación automática de challenges.**
