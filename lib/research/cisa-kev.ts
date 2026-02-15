/**
 * CISA KEV API Client
 * 
 * CISA Known Exploited Vulnerabilities Catalog client.
 * This catalog contains vulnerabilities that are actively being exploited.
 * Documentation: https://www.cisa.gov/known-exploited-vulnerabilities-catalog
 */

import type { ExploitedVulnerability, ResearchQuery } from '@/types/research'
import { cisaKevSchema } from '@/lib/validations/research'

const CISA_KEV_URL = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'
const DEFAULT_TIMEOUT = 10000 // 10 seconds

interface CISAKEVResponse {
    title: string
    catalogVersion: string
    dateReleased: string
    count: number
    vulnerabilities: Array<{
        cveID: string
        vendorProject: string
        product: string
        vulnerabilityName: string
        dateAdded: string
        shortDescription: string
        requiredAction: string
        dueDate: string
        notes: string
    }>
}

/**
 * Query CISA KEV for exploited vulnerabilities
 * 
 * @param query - Research query with topic and keywords
 * @returns Array of exploited vulnerabilities
 */
export async function queryCISAKEV(query: ResearchQuery): Promise<ExploitedVulnerability[]> {
    try {
        // Create AbortController for timeout
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT)

        try {
            const response = await fetch(CISA_KEV_URL, {
                headers: {
                    'Accept': 'application/json',
                },
                signal: controller.signal,
            })

            clearTimeout(timeoutId)

            if (!response.ok) {
                throw new Error(`CISA KEV API error: ${response.status} ${response.statusText}`)
            }

            const data: CISAKEVResponse = await response.json()

            // Filter by keywords if provided
            const keywords = [query.topic, ...(query.keywords || [])].map(k => k.toLowerCase())
            const services = (query.services || []).map(s => s.toLowerCase())

            const filtered = data.vulnerabilities.filter((vuln) => {
                const searchText = `${vuln.cveID} ${vuln.vendorProject} ${vuln.product} ${vuln.vulnerabilityName} ${vuln.shortDescription}`.toLowerCase()

                // Match keywords
                const matchesKeywords = keywords.length === 0 || keywords.some(k => searchText.includes(k))

                // Match services
                const matchesServices = services.length === 0 || services.some(s =>
                    searchText.includes(s) || vuln.vendorProject.toLowerCase().includes(s)
                )

                return matchesKeywords && matchesServices
            })

            const exploited = filtered.map((vuln) => {
                const data = {
                    cve: vuln.cveID,
                    vendorProject: vuln.vendorProject,
                    product: vuln.product,
                    vulnerabilityName: vuln.vulnerabilityName,
                    dateAdded: vuln.dateAdded,
                    shortDescription: vuln.shortDescription,
                    requiredAction: vuln.requiredAction,
                    dueDate: vuln.dueDate,
                    notes: vuln.notes,
                }

                // Validate with Zod schema
                const validationResult = cisaKevSchema.safeParse(data)
                if (!validationResult.success) {
                    console.warn(`Invalid CISA KEV data for ${vuln.cveID}:`, validationResult.error.errors)
                    // Return data anyway (best effort)
                    return data as ExploitedVulnerability
                }

                return validationResult.data
            })

            return exploited
        } catch (error) {
            clearTimeout(timeoutId)
            if (error instanceof Error && error.name === 'AbortError') {
                throw new Error('CISA KEV API request timeout')
            }
            throw error
        }
    } catch (error) {
        console.error('Error querying CISA KEV:', error)
        throw new Error(`Failed to query CISA KEV: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
}

/**
 * Check if a CVE is in the CISA KEV catalog (exploited)
 */
export async function isExploited(cveId: string): Promise<boolean> {
    try {
        const exploited = await queryCISAKEV({
            topic: cveId,
            keywords: [],
            maxResults: 1,
        })
        return exploited.some(v => v.cve === cveId)
    } catch (error) {
        console.error('Error checking if CVE is exploited:', error)
        return false // Fail gracefully
    }
}
