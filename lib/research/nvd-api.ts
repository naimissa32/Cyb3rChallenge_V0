/**
 * NVD API Client
 * 
 * National Vulnerability Database API client for querying CVEs.
 * Documentation: https://nvd.nist.gov/developers/vulnerabilities
 */

import type { CVE, ResearchQuery } from '@/types/research'
import { cveSchema } from '@/lib/validations/research'

const NVD_API_BASE = 'https://services.nvd.nist.gov/rest/json/cves/2.0'
const DEFAULT_TIMEOUT = 10000 // 10 seconds

interface NVDResponse {
    totalResults: number
    vulnerabilities: Array<{
        cve: {
            id: string
            descriptions: Array<{
                lang: string
                value: string
            }>
            published: string
            lastModified: string
            references: Array<{
                url: string
                source: string
            }>
            metrics?: {
                cvssMetricV31?: Array<{
                    cvssData: {
                        baseScore: number
                        baseSeverity: string
                        vectorString: string
                    }
                }>
                cvssMetricV30?: Array<{
                    cvssData: {
                        baseScore: number
                        baseSeverity: string
                        vectorString: string
                    }
                }>
                cvssMetricV2?: Array<{
                    cvssData: {
                        baseScore: number
                        baseSeverity: string
                        vectorString: string
                    }
                }>
            }
        }
    }>
}

/**
 * Query NVD API for CVEs
 * 
 * @param query - Research query with topic, keywords, and time range
 * @returns Array of CVE objects
 */
export async function queryNVD(query: ResearchQuery): Promise<CVE[]> {
    try {
        const keywordSearch = query.keywords.join(' OR ')
        const params = new URLSearchParams({
            keywordSearch: keywordSearch || query.topic,
            resultsPerPage: String(query.maxResults || 20),
        })

        // Add date range if provided
        if (query.timeRange && typeof query.timeRange === 'object') {
            params.append('pubStartDate', query.timeRange.start.toISOString())
            params.append('pubEndDate', query.timeRange.end.toISOString())
        } else if (query.timeRange && typeof query.timeRange === 'string') {
            // Parse time range strings like "last 6 months"
            const dateRange = parseTimeRange(query.timeRange)
            if (dateRange) {
                params.append('pubStartDate', dateRange.start.toISOString())
                params.append('pubEndDate', dateRange.end.toISOString())
            }
        }

        // Add API key if available (increases rate limit from 5 to 50 req/30s)
        const apiKey = process.env.NVD_API_KEY
        const headers: HeadersInit = {
            'Accept': 'application/json',
        }
        if (apiKey) {
            headers['apiKey'] = apiKey
        }

        // Create AbortController for timeout
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT)

        try {
            const response = await fetch(`${NVD_API_BASE}?${params.toString()}`, {
                headers,
                signal: controller.signal,
            })

            clearTimeout(timeoutId)

            if (!response.ok) {
                throw new Error(`NVD API error: ${response.status} ${response.statusText}`)
            }

            const data: NVDResponse = await response.json()

            const cves: CVE[] = data.vulnerabilities.map((vuln) => {
                const cve = vuln.cve
                const cvssData = cve.metrics?.cvssMetricV31?.[0]?.cvssData ||
                    cve.metrics?.cvssMetricV30?.[0]?.cvssData ||
                    cve.metrics?.cvssMetricV2?.[0]?.cvssData

                // Extract affected systems from description and references
                const affectedSystems = extractAffectedSystems(cve.descriptions[0]?.value || '', query.services || [])

                // Extract attack vectors from description
                const attackVectors = extractAttackVectors(cve.descriptions[0]?.value || '')

                const cveData = {
                    cve: cve.id,
                    title: cve.descriptions.find(d => d.lang === 'en')?.value || cve.id,
                    severity: mapSeverity(cvssData?.baseSeverity || 'NONE'),
                    cvssScore: cvssData?.baseScore || 0,
                    cvssVector: cvssData?.vectorString,
                    affectedSystems,
                    attackVectors,
                    description: cve.descriptions.find(d => d.lang === 'en')?.value || '',
                    published: cve.published,
                    references: cve.references.map(r => r.url),
                    exploitability: 'unknown' as const, // Will be enriched by CISA KEV check
                }

                // Validate with Zod schema
                const validationResult = cveSchema.safeParse(cveData)
                if (!validationResult.success) {
                    console.warn(`Invalid CVE data for ${cve.id}:`, validationResult.error.errors)
                    // Return with defaults for invalid fields
                    return {
                        ...cveData,
                        cvssScore: Math.max(0, Math.min(10, cveData.cvssScore)),
                        severity: cveData.severity === 'NONE' ? 'LOW' : cveData.severity,
                    } as CVE
                }

                return validationResult.data
            })

            return cves
        } catch (error) {
            clearTimeout(timeoutId)
            if (error instanceof Error && error.name === 'AbortError') {
                throw new Error('NVD API request timeout')
            }
            throw error
        }
    } catch (error) {
        console.error('Error querying NVD API:', error)
        throw new Error(`Failed to query NVD API: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
}

/**
 * Parse time range string to Date range
 */
function parseTimeRange(timeRange: string): { start: Date; end: Date } | null {
    const now = new Date()
    const end = new Date(now)

    if (timeRange.includes('last')) {
        const match = timeRange.match(/last\s+(\d+)\s*(month|year|day)/i)
        if (match) {
            const amount = parseInt(match[1])
            const unit = match[2].toLowerCase()
            const start = new Date(now)

            if (unit === 'month') {
                start.setMonth(start.getMonth() - amount)
            } else if (unit === 'year') {
                start.setFullYear(start.getFullYear() - amount)
            } else if (unit === 'day') {
                start.setDate(start.getDate() - amount)
            }

            return { start, end }
        }
    } else if (timeRange.match(/^\d{4}$/)) {
        // Year format: "2024"
        const year = parseInt(timeRange)
        return {
            start: new Date(year, 0, 1),
            end: new Date(year, 11, 31, 23, 59, 59),
        }
    }

    return null
}

/**
 * Extract affected systems from description
 */
function extractAffectedSystems(description: string, services: string[]): string[] {
    const systems: string[] = []
    const commonSystems = ['AWS', 'Azure', 'GCP', 'Okta', 'Microsoft', 'Google', 'Oracle', 'IBM', 'Cisco']

    const allSystems = [...commonSystems, ...services]

    for (const system of allSystems) {
        if (description.toLowerCase().includes(system.toLowerCase())) {
            systems.push(system)
        }
    }

    return [...new Set(systems)] // Remove duplicates
}

/**
 * Extract attack vectors from description
 */
function extractAttackVectors(description: string): string[] {
    const vectors: string[] = []
    const commonVectors = [
        'session replay',
        'token reuse',
        'privilege escalation',
        'sql injection',
        'xss',
        'csrf',
        'authentication bypass',
        'authorization bypass',
        'remote code execution',
        'path traversal',
    ]

    const lowerDescription = description.toLowerCase()

    for (const vector of commonVectors) {
        if (lowerDescription.includes(vector)) {
            vectors.push(vector)
        }
    }

    return vectors
}

/**
 * Map NVD severity to our severity type
 */
function mapSeverity(severity: string): CVE['severity'] {
    const upper = severity.toUpperCase()
    if (upper === 'CRITICAL') return 'CRITICAL'
    if (upper === 'HIGH') return 'HIGH'
    if (upper === 'MEDIUM') return 'MEDIUM'
    if (upper === 'LOW') return 'LOW'
    return 'NONE'
}
