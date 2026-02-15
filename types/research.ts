// Research Query Types
export interface ResearchQuery {
  topic: string           // Main topic (e.g., "AWS IAM")
  keywords: string[]      // Related keywords
  services?: string[]     // Specific services (e.g., ["AWS", "Okta"])
  timeRange?: {
    start: Date
    end: Date
  } | string             // "last 6 months", "2024", or DateRange
  maxResults?: number    // Limit results (default: 20)
  focus?: 'vulnerabilities' | 'incidents' | 'techniques' | 'all'
}

// CVE Types
export interface CVE {
  cve: string                    // CVE-2024-12345
  title: string                  // Título descriptivo
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE'
  cvssScore: number              // 0-10
  cvssVector?: string            // CVSS vector string
  affectedSystems: string[]      // ["AWS IAM", "Okta SSO"]
  attackVectors: string[]        // ["Session replay", "Token reuse"]
  description: string            // Descripción técnica
  published: string              // Fecha de publicación (ISO string)
  references: string[]           // URLs de referencias
  exploitability: 'exploited' | 'poc' | 'theoretical' | 'unknown'
}

// Exploited Vulnerability (from CISA KEV)
export interface ExploitedVulnerability {
  cve: string
  vendorProject: string
  product: string
  vulnerabilityName: string
  dateAdded: string
  shortDescription: string
  requiredAction: string
  dueDate: string
  notes: string
}

// Security Incident
export interface SecurityIncident {
  id: string
  title: string
  summary: string
  date: string                    // ISO date string
  affectedOrganizations: string[]
  attackType: string[]
  impact: string
  source: string                  // URL source
  references: string[]
}

// Research Result
export interface ResearchResult {
  source: string          // Source URL or name
  title: string           // Article/title
  summary: string          // Key points summary
  cves?: string[]          // Related CVEs
  date: string            // Publication date (ISO string)
  relevance: number       // Relevance score (0-1)
  keyFacts: string[]      // Extracted key facts
  type: 'cve' | 'incident' | 'advisory' | 'article' | 'documentation'
}

// Vulnerability Info (from Vulnerability Extractor)
export interface VulnerabilityInfo {
  cve: string
  title: string
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE'
  cvssScore: number
  affectedSystems: string[]
  attackVectors: string[]
  description: string
  published: string
  references: string[]
  exploitability: 'exploited' | 'poc' | 'theoretical' | 'unknown'
}

// Attack Structure (from Attack Structure Analyzer)
export interface AttackStructure {
  initialAccess: string
  execution: string[]
  persistence: string[]
  privilegeEscalation: string[]
  defenseEvasion: string[]
  credentialAccess: string[]
  discovery: string[]
  lateralMovement: string[]
  collection: string[]
  exfiltration: string[]
  impact: string[]
  mitreTechniques: string[]      // MITRE ATT&CK technique IDs
  mitreTactics: string[]         // MITRE ATT&CK tactics
  attackChain: AttackStep[]
}

export interface AttackStep {
  step: number
  technique: string              // MITRE technique ID
  description: string            // How it was executed
  evidence: string               // Evidence of the step
  timestamp?: string             // When it occurred
}

// Resolution Info (from Resolution Extractor)
export interface ResolutionInfo {
  patches: PatchInfo[]
  mitigations: MitigationInfo[]
  workarounds: WorkaroundInfo[]
  bestPractices: string[]
  timeline: ResolutionStep[]
}

export interface PatchInfo {
  vendor: string
  product: string
  version: string
  releaseDate: string
  description: string
  downloadUrl?: string
  cveIds: string[]
}

export interface MitigationInfo {
  type: 'configuration' | 'network' | 'access' | 'monitoring' | 'other'
  description: string
  steps: string[]
  effectiveness: 'high' | 'medium' | 'low'
}

export interface WorkaroundInfo {
  description: string
  steps: string[]
  limitations: string[]
  temporary: boolean
}

export interface ResolutionStep {
  date: string
  action: string
  description: string
  source: string
}

// Enriched Context (from Context Enricher)
export interface EnrichedContext {
  rootCause: string              // Technical root cause
  attackMechanism: string        // How the attack worked
  similarIncidents: string[]     // References to similar incidents
  businessImpact: string          // Business impact description
  technicalImpact: string        // Technical impact description
  userImpact: string             // User impact description
  eventTimeline: EventTimelineItem[]
}

export interface EventTimelineItem {
  date: string
  event: string
  description: string
  source: string
}

// Validated Information (final output from Information Validator)
export interface ValidatedInformation {
  vulnerabilities: VulnerabilityInfo[]
  attackStructure: AttackStructure
  resolution: ResolutionInfo
  context: EnrichedContext
  credibilityScore: number       // 0-100
  sources: string[]               // All source URLs
  validatedAt: string             // ISO timestamp
}

// Research Cache
export interface ResearchCache {
  id: string
  cacheKey: string                // Hash of research query
  data: ValidatedInformation       // Cached research results
  createdAt: Date
  expiresAt: Date
}

// Complete Research Result (returned by Research Agent)
export interface CompleteResearchResult {
  query: ResearchQuery
  results: ResearchResult[]
  vulnerabilities: VulnerabilityInfo[]
  incidents: SecurityIncident[]
  validated: ValidatedInformation | null
  metadata: {
    queriedAt: string
    sourcesCount: number
    cacheHit: boolean
    processingTimeMs: number
  }
}
