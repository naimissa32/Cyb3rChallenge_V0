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
│  │ - Web Scraping    │──────────────▶│ - Anthropic API   │    │
│  │ - Security Feeds  │  Research     │ - Prompt Eng.     │    │
│  │ - Caching         │  Data         │ - RAG             │    │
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

#### Paso 2.4: Web Scraping de Security Blogs

**Fuentes Prioritarias**:
1. **The Hacker News**: `https://thehackernews.com/search/label/`
2. **Krebs on Security**: `https://krebsonsecurity.com/`
3. **Bleeping Computer**: `https://www.bleepingcomputer.com/tag/security/`
4. **Dark Reading**: `https://www.darkreading.com/`

**Implementación con Cheerio**:
```typescript
import * as cheerio from 'cheerio';

async function scrapeSecurityBlog(url: string, keywords: string[]) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; Cyb3rChallenge/1.0)'
    }
  });
  
  const html = await response.text();
  const $ = cheerio.load(html);
  
  const articles = [];
  
  // Buscar artículos relevantes
  $('article, .post, .news-item').each((i, elem) => {
    const title = $(elem).find('h2, h3, .title').text();
    const link = $(elem).find('a').attr('href');
    const date = $(elem).find('.date, time').attr('datetime');
    const summary = $(elem).find('.excerpt, .summary').text();
    
    // Filtrar por keywords
    const titleLower = title.toLowerCase();
    if (keywords.some(kw => titleLower.includes(kw.toLowerCase()))) {
      articles.push({
        source: url,
        title,
        link: new URL(link, url).href,
        date,
        summary
      });
    }
  });
  
  return articles;
}
```

**Respetando robots.txt**:
```typescript
async function checkRobotsTxt(baseUrl: string, path: string) {
  const robotsUrl = new URL('/robots.txt', baseUrl).href;
  const response = await fetch(robotsUrl);
  const robotsTxt = await response.text();
  
  // Parsear robots.txt (usar librería como 'robots-parser')
  const parser = new RobotsParser(robotsTxt);
  return parser.isAllowed('Cyb3rChallenge/1.0', path);
}
```

#### Paso 2.5: Consulta a OWASP Top 10

**Fuente**: `https://owasp.org/www-project-top-ten/`

**Extracción**:
```typescript
async function getOWASPTop10() {
  // OWASP Top 10 2021/2023 es estático, pero podemos scrapear
  const response = await fetch('https://owasp.org/www-project-top-ten/');
  const html = await response.text();
  const $ = cheerio.load(html);
  
  const top10 = [];
  
  $('.top10-item').each((i, elem) => {
    top10.push({
      rank: i + 1,
      title: $(elem).find('h3').text(),
      description: $(elem).find('p').text(),
      link: $(elem).find('a').attr('href')
    });
  });
  
  return top10;
}
```

#### Paso 2.6: Agregación y Procesamiento de Resultados

**Research Agent agrega todos los resultados**:
```typescript
async function aggregateResearch(query: ResearchQuery) {
  // Ejecutar todas las consultas en paralelo
  const [cves, cisaVulns, blogArticles, owasp] = await Promise.all([
    queryNVD(query.keywords, query.timeRange),
    queryCISAKEV(),
    Promise.all([
      scrapeSecurityBlog('https://thehackernews.com/search/label/Okta', query.keywords),
      scrapeSecurityBlog('https://krebsonsecurity.com/', query.keywords)
    ]).then(results => results.flat()),
    getOWASPTop10()
  ]);
  
  // Procesar y estructurar
  const researchData = {
    cves: cves.map(cve => ({
      id: cve.cve,
      title: cve.title,
      severity: cve.severity,
      score: cve.cvssScore,
      published: cve.published,
      references: cve.references,
      description: cve.description,
      relevance: calculateRelevance(cve, query)  // 0-1 score
    })),
    
    exploited: cisaVulns.map(v => ({
      cve: v.cve,
      title: v.title,
      dateAdded: v.dateAdded,
      requiredAction: v.requiredAction,
      vendor: v.vendor,
      product: v.product
    })),
    
    incidents: blogArticles.map(article => ({
      source: article.source,
      title: article.title,
      url: article.link,
      date: article.date,
      summary: article.summary,
      relevance: calculateRelevance(article, query)
    })),
    
    owasp: owasp.filter(item => 
      query.keywords.some(kw => 
        item.title.toLowerCase().includes(kw.toLowerCase())
      )
    )
  };
  
  // Ordenar por relevancia
  researchData.cves.sort((a, b) => b.relevance - a.relevance);
  researchData.incidents.sort((a, b) => b.relevance - a.relevance);
  
  // Limitar resultados
  researchData.cves = researchData.cves.slice(0, 10);
  researchData.incidents = researchData.incidents.slice(0, 5);
  
  return researchData;
}
```

**Cálculo de Relevancia**:
```typescript
function calculateRelevance(item: any, query: ResearchQuery): number {
  let score = 0;
  const text = `${item.title} ${item.description || ''}`.toLowerCase();
  
  // Keywords matching
  query.keywords.forEach(keyword => {
    if (text.includes(keyword.toLowerCase())) {
      score += 0.3;
    }
  });
  
  // Services matching
  query.services.forEach(service => {
    if (text.includes(service.toLowerCase())) {
      score += 0.2;
    }
  });
  
  // Recency (más reciente = más relevante)
  if (item.published || item.date) {
    const daysAgo = getDaysAgo(item.published || item.date);
    score += Math.max(0, 0.3 * (1 - daysAgo / 365));  // Decay over 1 year
  }
  
  // Severity (más severo = más relevante)
  if (item.severity === 'CRITICAL') score += 0.2;
  else if (item.severity === 'HIGH') score += 0.15;
  else if (item.severity === 'MEDIUM') score += 0.1;
  
  return Math.min(1, score);
}
```

#### Paso 2.7: Caching de Resultados

**Estrategia de Cache (Supabase/Redis)**:
```typescript
async function getCachedResearch(query: ResearchQuery) {
  const cacheKey = `research:${query.topic}:${query.keywords.join(',')}:${query.timeRange}`;
  
  // Intentar obtener de cache
  const cached = await supabase
    .from('research_cache')
    .select('*')
    .eq('cache_key', cacheKey)
    .single();
  
  if (cached.data && !isExpired(cached.data.created_at, 24)) {  // 24h TTL
    return cached.data.research_data;
  }
  
  // Si no hay cache o expiró, hacer investigación
  const researchData = await aggregateResearch(query);
  
  // Guardar en cache
  await supabase
    .from('research_cache')
    .upsert({
      cache_key: cacheKey,
      research_data: researchData,
      created_at: new Date().toISOString()
    });
  
  return researchData;
}
```

#### Paso 2.8: Retorno al Chat Orchestrator

**Research Agent retorna**:
```typescript
{
  success: true,
  researchData: {
    cves: [...],        // Top 10 CVEs más relevantes
    exploited: [...],   // Vulnerabilidades explotadas activamente
    incidents: [...],    // Top 5 incidentes recientes
    owasp: [...],       // OWASP Top 10 relevantes
    summary: "Found 10 CVEs, 2 actively exploited vulnerabilities, and 5 recent incidents related to AWS IAM and Okta..."
  },
  sources: [
    "NVD API",
    "CISA KEV",
    "The Hacker News",
    "OWASP"
  ],
  timestamp: "2025-02-15T10:30:00Z"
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

**Construcción del Prompt**:
```typescript
function buildChallengePrompt(userParams: UserParams, researchData: ResearchData) {
  const systemPrompt = `You are an expert cybersecurity trainer creating realistic, educational security challenges based on current threats and vulnerabilities.

Your challenges must be:
- Technically accurate and based on real-world scenarios
- Educational with detailed explanations
- Appropriate for the target audience level
- Engaging and realistic (War Room style)
- Based on recent vulnerabilities and incidents`;

  const contextSection = `
## Research Context (Recent Vulnerabilities & Incidents)

### Critical CVEs Found:
${researchData.cves.slice(0, 5).map(cve => `
- **${cve.id}** (${cve.severity}, CVSS ${cve.score}): ${cve.title}
  Published: ${cve.published}
  Description: ${cve.description}
  References: ${cve.references.join(', ')}
`).join('\n')}

### Actively Exploited Vulnerabilities:
${researchData.exploited.map(v => `
- **${v.cve}**: ${v.title}
  Added to KEV: ${v.dateAdded}
  Required Action: ${v.requiredAction}
`).join('\n')}

### Recent Security Incidents:
${researchData.incidents.slice(0, 3).map(inc => `
- **${inc.title}** (${inc.date})
  Source: ${inc.source}
  Summary: ${inc.summary}
  Link: ${inc.url}
`).join('\n')}

### OWASP Top 10 Relevance:
${researchData.owasp.map(item => `- ${item.rank}. ${item.title}: ${item.description}`).join('\n')}
`;

  const userRequestSection = `
## User Request

Topic: ${userParams.topic}
Focus: ${userParams.focus}
Audience: ${userParams.audience}
Question Count: ${userParams.questionCount}
Include CLI Commands: ${userParams.includeCommands}
War Room Mode: ${userParams.warRoomMode}
`;

  const instructionsSection = `
## Challenge Generation Instructions

Generate a cybersecurity challenge with the following structure:

1. **Title**: Clear, descriptive title (e.g., "AWS IAM Privilege Escalation via Okta Session Replay")

2. **Scenario**: 2-3 paragraphs describing a realistic incident scenario based on the research data above. Make it feel like a real security incident that the user needs to respond to.

3. **Questions**: ${userParams.questionCount} questions total:
   - Mix of multiple-choice (3-4 options) and open-ended (CLI commands)
   - Each question should test practical knowledge
   - Questions should build on each other (narrative progression)
   - For CLI questions, specify the exact command expected

4. **For Each Question**:
   - **Question Text**: Clear, contextual question
   - **Type**: "multiple-choice" or "open-ended"
   - **Options** (if multiple-choice): 3-4 plausible options, only one correct
   - **Correct Answer**: The correct option index (0-based) or expected command/text
   - **Explanation**: Detailed explanation (2-3 sentences) explaining:
     * Why the correct answer is right
     * Why other options are wrong (if applicable)
     * Real-world context from the research data
     * Links to relevant CVEs or sources

5. **Sources**: Include references to the CVEs and incidents used in the challenge

## Output Format

Return a valid JSON object with this exact structure:
{
  "title": "string",
  "scenario": "string (2-3 paragraphs)",
  "questions": [
    {
      "type": "multiple-choice" | "open-ended",
      "text": "string",
      "options": ["option1", "option2", ...] (only for multiple-choice),
      "correctAnswer": 0 (for multiple-choice) | "expected command/text" (for open-ended),
      "explanation": "string (2-3 sentences with context)",
      "sources": ["url1", "url2", ...]
    }
  ],
  "researchSources": [
    {"cve": "CVE-2024-12345", "url": "https://..."},
    {"incident": "Title", "url": "https://..."}
  ]
}
`;

  return {
    system: systemPrompt,
    user: `${contextSection}\n\n${userRequestSection}\n\n${instructionsSection}`
  };
}
```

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
│   ├── security-blogs.ts             # Web scraping
│   └── owasp.ts                      # OWASP data
│
├── llm/
│   ├── openai-client.ts              # OpenAI integration
│   ├── anthropic-client.ts           # Anthropic integration
│   ├── prompt-builder.ts               # Prompt construction
│   └── response-parser.ts             # JSON parsing & validation
│
└── cache/
    └── research-cache.ts             # Caching strategy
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

## 🎯 Próximos Pasos de Implementación

1. ✅ **Crear estructura de archivos** (lib/services, lib/research, lib/llm)
2. ✅ **Implementar Research Agent** (NVD API, CISA KEV, web scraping)
3. ✅ **Implementar AI/LLM Specialist** (OpenAI/Anthropic, prompt building)
4. ✅ **Implementar Chat Orchestrator** (conversación, state management)
5. ✅ **Crear API Routes** (POST /api/challenges/generate)
6. ✅ **Integrar con Frontend** (chat UI, progress indicators)
7. ✅ **Testing** (unit tests, integration tests)

---

**Este documento es la guía completa para implementar el sistema de generación automática de challenges.**
