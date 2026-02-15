/**
 * Research Agent - Main Coordinator
 * 
 * Coordinates all research sources (APIs + RSS) to gather comprehensive
 * cybersecurity intelligence for challenge generation.
 */

import { queryNVD } from './nvd-api'
import { queryCISAKEV, isExploited } from './cisa-kev'
import { queryGitHubAdvisories } from './github-advisories'
import { queryMITREAttack } from './mitre-attack'
import { queryRSSFeeds } from './rss-feeds'
import { getCachedResearch, cacheResearch } from './cache'

// Processing agents
import { extractVulnerabilities } from './agents/vulnerability-extractor'
import { analyzeAttackStructure } from './agents/attack-structure-analyzer'
import { extractResolution } from './agents/resolution-extractor'
import { enrichContext } from './agents/context-enricher'
import { validateInformation } from './agents/information-validator'

import type {
    ResearchQuery,
    CompleteResearchResult,
    ResearchResult,
    CVE,
    VulnerabilityInfo,
    SecurityIncident,
    ValidatedInformation,
    AttackStructure,
    ResolutionInfo,
    EnrichedContext,
} from '@/types/research'

/**
 * Perform comprehensive research on a cybersecurity topic
 * 
 * @param query - Research query with topic, keywords, services, etc.
 * @returns Complete research result with all aggregated data
 */
export async function performResearch(query: ResearchQuery): Promise<CompleteResearchResult> {
    const startTime = Date.now()

    // Check cache first
    const cached = await getCachedResearch(query)
    if (cached) {
        return {
            ...cached,
            metadata: {
                ...cached.metadata,
                cacheHit: true,
                processingTimeMs: Date.now() - startTime,
            },
        }
    }

    try {
        // Execute all research sources in parallel for maximum speed
        const [cves, exploited, githubCves, mitreTechniques, rssResults] = await Promise.allSettled([
            queryNVD(query),
            queryCISAKEV(query),
            queryGitHubAdvisories(query),
            queryMITREAttack(query),
            queryRSSFeeds(query),
        ])

        // Process NVD CVEs
        let allCVEs: CVE[] = []
        if (cves.status === 'fulfilled') {
            allCVEs = cves.value
        } else {
            console.error('NVD API error:', cves.reason)
        }

        // Process CISA KEV (exploited vulnerabilities)
        const exploitedCVEs: string[] = []
        if (exploited.status === 'fulfilled' && Array.isArray(exploited.value)) {
            exploited.value.forEach(v => exploitedCVEs.push(v.cve))

            // Enrich CVEs with exploitability status
            for (const cve of allCVEs) {
                if (exploitedCVEs.includes(cve.cve)) {
                    cve.exploitability = 'exploited'
                }
            }
        } else {
            console.error('CISA KEV API error:', exploited.reason)
        }

        // Process GitHub Advisories
        if (githubCves.status === 'fulfilled') {
            // Merge GitHub CVEs with NVD CVEs (deduplicate by CVE ID)
            const existingCveIds = new Set(allCVEs.map(c => c.cve))
            for (const githubCve of githubCves.value) {
                if (!existingCveIds.has(githubCve.cve)) {
                    allCVEs.push(githubCve)
                    existingCveIds.add(githubCve.cve)
                }
            }
        } else {
            console.error('GitHub Advisories API error:', githubCves.reason)
        }

        // Process RSS results
        const allResults: ResearchResult[] = []
        if (rssResults.status === 'fulfilled' && Array.isArray(rssResults.value)) {
            allResults.push(...rssResults.value)
        } else {
            console.error('RSS Feeds error:', rssResults.reason)
        }

        // Extract incidents from RSS results
        const incidents: SecurityIncident[] = allResults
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

        // Limit CVEs to top results by relevance (CVSS score + recency)
        const sortedCVEs = allCVEs
            .sort((a, b) => {
                // Sort by CVSS score (higher first)
                if (b.cvssScore !== a.cvssScore) {
                    return b.cvssScore - a.cvssScore
                }
                // Then by recency (newer first)
                return new Date(b.published).getTime() - new Date(a.published).getTime()
            })
            .slice(0, query.maxResults || 20)

        // Aggregate all sources
        const allSources = [
            ...sortedCVEs.map(c => c.references).flat(),
            ...allResults.map(r => r.source),
        ]

        // Build summary
        const summary = buildSummary(sortedCVEs, incidents, allResults, mitreTechniques)

        const processingTime = Date.now() - startTime

        // Convert CVEs to VulnerabilityInfo format (they're compatible)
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

        // Combine all text for processing agents
        const combinedText = [
            ...sortedCVEs.map(c => `${c.title}. ${c.description}`),
            ...allResults.map(r => `${r.title}. ${r.summary}`),
            ...incidents.map(i => `${i.title}. ${i.summary}`),
        ].join(' ')

        // Process with agents
        let validated: ValidatedInformation | null = null
        
        try {
            // Step 1: Vulnerability Extractor
            const extractedVulnerabilities = await extractVulnerabilities(combinedText)
            const vulnerabilities = extractedVulnerabilities.length > 0 
                ? extractedVulnerabilities 
                : rawVulnerabilities

            // Step 2: Attack Structure Analyzer
            const primaryVuln = vulnerabilities[0]
            const attackStructure = await analyzeAttackStructure(
                combinedText,
                primaryVuln ? { attackVectors: primaryVuln.attackVectors } : undefined
            )

            // Step 3: Resolution Extractor
            const resolution = await extractResolution(combinedText)

            // Step 4: Context Enricher
            const context = await enrichContext(
                combinedText,
                primaryVuln,
                attackStructure
            )

            // Step 5: Information Validator
            validated = await validateInformation(
                vulnerabilities,
                attackStructure,
                resolution,
                context,
                allSources
            )
        } catch (error) {
            console.error('Error in processing agents:', error)
            // Continue with raw data if processing fails
        }

        const result: CompleteResearchResult = {
            query,
            results: allResults,
            vulnerabilities: validated?.vulnerabilities || rawVulnerabilities,
            incidents,
            validated,
            metadata: {
                queriedAt: new Date().toISOString(),
                sourcesCount: allSources.length,
                cacheHit: false,
                processingTimeMs: processingTime,
            },
        }

        // Cache the result (async, don't wait)
        cacheResearch(query, result).catch(error => {
            console.error('Error caching research result:', error)
        })

        return result
    } catch (error) {
        console.error('Error in performResearch:', error)
        throw new Error(`Research failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
}

/**
 * Extract organization names from text
 */
function extractOrganizations(text: string): string[] {
    const commonOrgs = ['Microsoft', 'Google', 'AWS', 'Okta', 'Salesforce', 'Oracle', 'IBM', 'Cisco']
    const found: string[] = []

    for (const org of commonOrgs) {
        if (text.toLowerCase().includes(org.toLowerCase())) {
            found.push(org)
        }
    }

    return [...new Set(found)]
}

/**
 * Extract attack types from text
 */
function extractAttackTypes(text: string): string[] {
    const attackTypes = [
        'ransomware',
        'phishing',
        'data breach',
        'ddos',
        'malware',
        'sql injection',
        'xss',
        'privilege escalation',
        'session hijacking',
    ]

    const lowerText = text.toLowerCase()
    return attackTypes.filter(type => lowerText.includes(type))
}

/**
 * Build summary of research results
 */
function buildSummary(
    cves: CVE[],
    incidents: SecurityIncident[],
    results: ResearchResult[],
    mitreTechniques: PromiseSettledResult<any>
): string {
    const parts: string[] = []

    if (cves.length > 0) {
        parts.push(`Found ${cves.length} relevant CVEs`)
        const critical = cves.filter(c => c.severity === 'CRITICAL').length
        if (critical > 0) {
            parts.push(`${critical} critical vulnerabilities`)
        }
    }

    if (incidents.length > 0) {
        parts.push(`${incidents.length} security incidents`)
    }

    if (results.length > 0) {
        parts.push(`${results.length} articles and advisories`)
    }

    if (mitreTechniques.status === 'fulfilled' && mitreTechniques.value.length > 0) {
        parts.push(`${mitreTechniques.value.length} MITRE ATT&CK techniques identified`)
    }

    return parts.join(', ') || 'No results found'
}
