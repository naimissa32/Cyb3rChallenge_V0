/**
 * RSS Feeds Parser
 * 
 * Parser for RSS/Atom feeds from security blogs and official sources.
 * Uses RESEARCH_SOURCES_CLASSIFICATION.md for source classification.
 */

import type { ResearchResult, ResearchQuery } from '@/types/research'

const DEFAULT_TIMEOUT = 5000 // 5 seconds per feed
const MAX_FEED_ITEMS = 20

// RSS Feed Sources (from RESEARCH_SOURCES_CLASSIFICATION.md)
interface RSSSource {
  name: string
  url: string
  level: 1 | 2 | 3 // Classification level
  reliability: number // 0-100
}

const RSS_SOURCES: RSSSource[] = [
  // Level 2: Official Sources
  {
    name: 'CISA Alerts',
    url: 'https://www.cisa.gov/news-events/cybersecurity-advisories/rss.xml',
    level: 2,
    reliability: 100,
  },
  {
    name: 'Microsoft Security Response Center',
    url: 'https://msrc.microsoft.com/blog/feed/',
    level: 2,
    reliability: 100,
  },
  {
    name: 'Google Security Blog',
    url: 'https://security.googleblog.com/feeds/posts/default',
    level: 2,
    reliability: 100,
  },
  // Level 3: Verified Experts
  {
    name: 'Krebs on Security',
    url: 'https://krebsonsecurity.com/feed/',
    level: 3,
    reliability: 95,
  },
  {
    name: 'Schneier on Security',
    url: 'https://www.schneier.com/feed/',
    level: 3,
    reliability: 95,
  },
  {
    name: 'SANS Internet Storm Center',
    url: 'https://isc.sans.edu/rssfeed.xml',
    level: 3,
    reliability: 95,
  },
  // Level 3: Recognized Sources
  {
    name: 'The Hacker News',
    url: 'https://feeds.feedburner.com/TheHackersNews',
    level: 3,
    reliability: 85,
  },
  {
    name: 'SecurityWeek',
    url: 'https://www.securityweek.com/rss.xml',
    level: 3,
    reliability: 85,
  },
  {
    name: 'ThreatPost',
    url: 'https://threatpost.com/feed/',
    level: 3,
    reliability: 85,
  },
  {
    name: 'Bleeping Computer',
    url: 'https://www.bleepingcomputer.com/feed/',
    level: 3,
    reliability: 85,
  },
  {
    name: 'Dark Reading',
    url: 'https://www.darkreading.com/rss.xml',
    level: 3,
    reliability: 85,
  },
]

interface RSSItem {
  title: string
  link: string
  description: string
  pubDate: string
  guid?: string
}

interface ParsedFeed {
  title: string
  items: RSSItem[]
}

/**
 * Parse RSS/Atom feed XML
 */
function parseFeedXML(xml: string): ParsedFeed | null {
  try {
    // Simple XML parsing (for MVP, we'll extract basic fields)
    // In production, consider using a proper XML parser library
    
    const titleMatch = xml.match(/<title[^>]*>([^<]+)<\/title>/i)
    const title = titleMatch ? titleMatch[1].trim() : 'Unknown Feed'

    const items: RSSItem[] = []
    
    // Match all item/entry elements (RSS uses <item>, Atom uses <entry>)
    const itemMatches = xml.matchAll(/<(?:item|entry)[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi)
    
    for (const match of itemMatches) {
      const itemXml = match[1]
      
      const itemTitleMatch = itemXml.match(/<title[^>]*>([^<]+)<\/title>/i)
      const linkMatch = itemXml.match(/<link[^>]*(?:href="([^"]+)"|>([^<]+)<\/link)/i)
      const descMatch = itemXml.match(/<(?:description|content|summary)[^>]*>([\s\S]*?)<\/(?:description|content|summary)>/i)
      const dateMatch = itemXml.match(/<(?:pubDate|published|updated)[^>]*>([^<]+)<\/(?:pubDate|published|updated)>/i)
      const guidMatch = itemXml.match(/<guid[^>]*>([^<]+)<\/guid>/i)

      if (itemTitleMatch && linkMatch) {
        items.push({
          title: itemTitleMatch[1].trim(),
          link: linkMatch[1] || linkMatch[2] || '',
          description: descMatch ? descMatch[1].replace(/<[^>]+>/g, '').trim() : '',
          pubDate: dateMatch ? dateMatch[1].trim() : new Date().toISOString(),
          guid: guidMatch ? guidMatch[1].trim() : undefined,
        })
      }
    }

    return { title, items }
  } catch (error) {
    console.error('Error parsing RSS feed XML:', error)
    return null
  }
}

/**
 * Fetch and parse a single RSS feed
 */
async function fetchFeed(source: RSSSource): Promise<ParsedFeed | null> {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT)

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
        // Don't throw, just log and return null for graceful degradation
        console.warn(`Feed fetch error for ${source.name}: ${response.status} ${response.statusText}`)
        return null
      }

      const xml = await response.text()
      return parseFeedXML(xml)
    } catch (error) {
      clearTimeout(timeoutId)
      if (error instanceof Error && error.name === 'AbortError') {
        console.warn(`Feed timeout: ${source.name}`)
        return null
      }
      // Don't throw, just log and return null for graceful degradation
      console.warn(`Error fetching feed ${source.name}:`, error)
      return null
    }
  } catch (error) {
    console.warn(`Error fetching feed ${source.name}:`, error)
    return null // Return null instead of throwing to allow other feeds to work
  }
}

/**
 * Calculate relevance score for an item
 */
function calculateRelevance(item: RSSItem, query: ResearchQuery): number {
  const keywords = [query.topic, ...(query.keywords || [])].map(k => k.toLowerCase())
  const services = (query.services || []).map(s => s.toLowerCase())
  
  const searchText = `${item.title} ${item.description}`.toLowerCase()
  
  let score = 0
  
  // Keyword matches
  for (const keyword of keywords) {
    if (searchText.includes(keyword)) {
      score += 10
    }
  }
  
  // Service matches
  for (const service of services) {
    if (searchText.includes(service)) {
      score += 15
    }
  }
  
  // Recency bonus (more recent = higher score)
  try {
    const pubDate = new Date(item.pubDate)
    const daysAgo = (Date.now() - pubDate.getTime()) / (1000 * 60 * 60 * 24)
    if (daysAgo < 30) score += 5
    if (daysAgo < 7) score += 10
  } catch {
    // Ignore date parsing errors
  }
  
  return Math.min(score, 100) // Cap at 100
}

/**
 * Extract CVEs from text
 */
function extractCVEs(text: string): string[] {
  const cveRegex = /CVE-\d{4}-\d{4,7}/gi
  const matches = text.match(cveRegex)
  return matches ? [...new Set(matches.map(m => m.toUpperCase()))] : []
}

/**
 * Query RSS feeds for security information
 * 
 * @param query - Research query with topic, keywords, and services
 * @returns Array of research results from RSS feeds
 */
export async function queryRSSFeeds(query: ResearchQuery): Promise<ResearchResult[]> {
  // Filter sources based on query
  let sourcesToQuery = RSS_SOURCES

  // If services are specified, prioritize relevant sources
  if (query.services && query.services.length > 0) {
    const services = query.services.map(s => s.toLowerCase())
    
    // Prioritize Microsoft feed if Microsoft is in services
    if (services.some(s => s.includes('microsoft') || s.includes('azure'))) {
      sourcesToQuery = [
        RSS_SOURCES.find(s => s.name.includes('Microsoft'))!,
        ...RSS_SOURCES.filter(s => !s.name.includes('Microsoft')),
      ].filter(Boolean) as RSSSource[]
    }
    
    // Prioritize Google feed if Google is in services
    if (services.some(s => s.includes('google') || s.includes('gcp'))) {
      sourcesToQuery = [
        RSS_SOURCES.find(s => s.name.includes('Google'))!,
        ...RSS_SOURCES.filter(s => !s.name.includes('Google')),
      ].filter(Boolean) as RSSSource[]
    }
  }

  // Fetch all feeds in parallel
  const feedPromises = sourcesToQuery.map(source => fetchFeed(source))
  const feeds = await Promise.all(feedPromises)

  // Process all feed items
  const allResults: ResearchResult[] = []

  for (let i = 0; i < feeds.length; i++) {
    const feed = feeds[i]
    const source = sourcesToQuery[i]

    if (!feed) continue // Skip failed feeds

    for (const item of feed.items.slice(0, MAX_FEED_ITEMS)) {
      const relevance = calculateRelevance(item, query)
      
      // Only include items with some relevance
      if (relevance > 0) {
        const cves = extractCVEs(`${item.title} ${item.description}`)
        
        allResults.push({
          source: source.name,
          title: item.title,
          summary: item.description.substring(0, 500), // Limit summary length
          cves: cves.length > 0 ? cves : undefined,
          date: item.pubDate,
          relevance: relevance / 100, // Normalize to 0-1
          keyFacts: extractKeyFacts(item.description),
          type: determineType(source.name, item.title),
        })
      }
    }
  }

  // Sort by relevance (highest first)
  allResults.sort((a, b) => b.relevance - a.relevance)

  // Limit results
  return allResults.slice(0, query.maxResults || 20)
}

/**
 * Extract key facts from description
 */
function extractKeyFacts(description: string): string[] {
  const facts: string[] = []
  const sentences = description.split(/[.!?]+/).filter(s => s.trim().length > 20)
  
  // Take first 3-5 sentences as key facts
  for (const sentence of sentences.slice(0, 5)) {
    const trimmed = sentence.trim()
    if (trimmed.length > 0) {
      facts.push(trimmed)
    }
  }
  
  return facts
}

/**
 * Determine result type based on source and title
 */
function determineType(sourceName: string, title: string): ResearchResult['type'] {
  const lowerTitle = title.toLowerCase()
  const lowerSource = sourceName.toLowerCase()
  
  if (lowerSource.includes('cisa') || lowerSource.includes('microsoft') || lowerSource.includes('google')) {
    return 'advisory'
  }
  
  if (lowerTitle.includes('cve') || lowerTitle.includes('vulnerability')) {
    return 'cve'
  }
  
  if (lowerTitle.includes('breach') || lowerTitle.includes('incident') || lowerTitle.includes('attack')) {
    return 'incident'
  }
  
  return 'article'
}
