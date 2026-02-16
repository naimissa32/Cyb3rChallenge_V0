/**
 * GitHub Security Advisories API Client
 * 
 * GitHub Security Advisories API client for querying vulnerabilities in open source repositories.
 * Documentation: https://docs.github.com/en/rest/security-advisories
 */

import type { CVE, ResearchQuery } from '@/types/research'

const GITHUB_API_BASE = 'https://api.github.com/advisories'
const DEFAULT_TIMEOUT = 10000 // 10 seconds

interface GitHubAdvisory {
  ghsa_id: string
  cve_id: string | null
  url: string
  html_url: string
  summary: string
  description: string
  severity: string
  cvss: {
    score: number
    vector_string: string
  } | null
  cwes: Array<{
    cwe_id: string
    name: string
  }>
  identifiers: Array<{
    type: string
    value: string
  }>
  published_at: string
  updated_at: string
  withdrawn_at: string | null
  vulnerabilities: Array<{
    package: {
      ecosystem: string
      name: string
    }
    severity: string
    vulnerable_version_range: string
    first_patched_version: string | null
  }>
}

interface GitHubResponse {
  total_count: number
  items: GitHubAdvisory[]
}

/**
 * Query GitHub Security Advisories API
 * 
 * @param query - Research query with topic, keywords, and time range
 * @returns Array of CVE objects
 */
export async function queryGitHubAdvisories(query: ResearchQuery): Promise<CVE[]> {
  try {
    // GitHub API requires authentication for higher rate limits
    // Use GITHUB_TOKEN if available, but it's optional
    const token = process.env.GITHUB_TOKEN
    const headers: HeadersInit = {
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    // Build search query
    const searchTerms = [query.topic, ...(query.keywords || [])].join(' ')
    const params = new URLSearchParams({
      q: searchTerms,
      per_page: String(query.maxResults || 20),
      sort: 'published',
      order: 'desc',
    })

    // Create AbortController for timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT)

    try {
      const response = await fetch(`${GITHUB_API_BASE}?${params.toString()}`, {
        headers,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        // GitHub API returns 403 if rate limited without auth
        if (response.status === 403) {
          console.warn('GitHub API rate limited. Consider adding GITHUB_TOKEN for higher limits.')
          return [] // Return empty array instead of failing
        }
        throw new Error(`GitHub API error: ${response.status} ${response.statusText}`)
      }

      const data: GitHubResponse = await response.json()

      // Validate that data.items exists and is an array
      if (!data || !data.items || !Array.isArray(data.items)) {
        console.warn('GitHub Advisories API returned invalid data structure')
        return []
      }

      return data.items
        .filter(advisory => advisory.cve_id) // Only include advisories with CVE IDs
        .map((advisory) => {
          // Extract affected systems from package ecosystem and name
          const affectedSystems = [
            advisory.vulnerabilities[0]?.package.ecosystem,
            advisory.vulnerabilities[0]?.package.name,
          ].filter(Boolean) as string[]

          // Extract attack vectors from CWEs
          const attackVectors = advisory.cwes.map(cwe => cwe.name.toLowerCase())

          // Map GitHub severity to our severity type
          const severity = mapGitHubSeverity(advisory.severity || advisory.cvss?.score || 0)

          return {
            cve: advisory.cve_id!,
            title: advisory.summary || advisory.ghsa_id,
            severity,
            cvssScore: advisory.cvss?.score || 0,
            cvssVector: advisory.cvss?.vector_string,
            affectedSystems,
            attackVectors,
            description: advisory.description || advisory.summary,
            published: advisory.published_at,
            references: [advisory.html_url, advisory.url].filter(Boolean),
            exploitability: 'unknown' as const, // Will be enriched by CISA KEV check
          }
        })
    } catch (error) {
      clearTimeout(timeoutId)
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('GitHub Advisories API request timeout')
      }
      throw error
    }
  } catch (error) {
    console.error('Error querying GitHub Advisories API:', error)
    // Return empty array instead of throwing to allow other sources to work
    return []
  }
}

/**
 * Map GitHub severity to our severity type
 */
function mapGitHubSeverity(severity: string | number): CVE['severity'] {
  if (typeof severity === 'number') {
    if (severity >= 9.0) return 'CRITICAL'
    if (severity >= 7.0) return 'HIGH'
    if (severity >= 4.0) return 'MEDIUM'
    if (severity > 0) return 'LOW'
    return 'NONE'
  }

  const upper = severity.toUpperCase()
  if (upper === 'CRITICAL') return 'CRITICAL'
  if (upper === 'HIGH') return 'HIGH'
  if (upper === 'MEDIUM') return 'MEDIUM'
  if (upper === 'LOW') return 'LOW'
  return 'NONE'
}
