export type NewsCategory =
  | "All"
  | "Ransomware"
  | "Phishing"
  | "Cloud"
  | "APT"
  | "Zero-Day"
  | "Data Breach"
  | "Malware"

export type NewsSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW"

export interface NewsItem {
  id: string           // hash(url) para deduplicación
  title: string
  summary: string      // snippet hasta 400 chars
  url: string
  source: string       // dominio extraído del URL (ej: "bleepingcomputer.com")
  publishedAt: string  // ISO date string o "unknown"
  category: NewsCategory
  severity: NewsSeverity
  cves: string[]       // CVEs extraídos con regex /CVE-\d{4}-\d{4,7}/gi
  relevanceScore: number
}

export interface NewsFeedResponse {
  items: NewsItem[]
  category: NewsCategory
  fetchedAt: string    // ISO timestamp
  cached: boolean
}

export interface NewsStore {
  taggedIds: Set<string>
  toggleTag: (id: string) => void
  clearTags: () => void
  isTagged: (id: string) => boolean
}
