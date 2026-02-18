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
import { logger, LogCategory, measureTime } from '@/lib/utils/logger'

/**
 * Perform comprehensive research on a cybersecurity topic
 * 
 * @param query - Research query with topic, keywords, services, etc.
 * @returns Complete research result with all aggregated data
 */
export async function performResearch(query: ResearchQuery): Promise<CompleteResearchResult> {
    const startTime = Date.now()
    
    logger.info(LogCategory.RESEARCH, 'perform_research', 'Starting research', {
        data: {
            topic: query.topic,
            keywords: query.keywords,
            services: query.services,
            timeRange: query.timeRange,
        },
    })

    // Check cache first
    const cached = await getCachedResearch(query)
    if (cached) {
        const cacheDuration = Date.now() - startTime
        logger.info(LogCategory.RESEARCH, 'perform_research', 'Cache hit - returning cached results', {
            duration: cacheDuration,
            vulnerabilitiesCount: cached.vulnerabilities?.length || 0,
        })
        return {
            ...cached,
            metadata: {
                ...cached.metadata,
                cacheHit: true,
                processingTimeMs: cacheDuration,
            },
        }
    }

    logger.debug(LogCategory.RESEARCH, 'perform_research', 'Cache miss - querying APIs', {
        data: { query },
    })

    try {
        // Execute all research sources in parallel for maximum speed
        logger.info(LogCategory.RESEARCH, 'query_apis', 'Querying all research sources in parallel', {
            data: {
                sources: ['NVD', 'CISA KEV', 'GitHub Advisories', 'MITRE ATT&CK', 'RSS Feeds'],
            },
        })
        
        const apiStartTime = Date.now()
        const [cves, exploited, githubCves, mitreTechniques, rssResults] = await Promise.allSettled([
            measureTime(LogCategory.API, 'query_nvd', () => queryNVD(query)),
            measureTime(LogCategory.API, 'query_cisa_kev', () => queryCISAKEV(query)),
            measureTime(LogCategory.API, 'query_github', () => queryGitHubAdvisories(query)),
            measureTime(LogCategory.API, 'query_mitre', () => queryMITREAttack(query)),
            measureTime(LogCategory.API, 'query_rss', () => queryRSSFeeds(query)),
        ])
        const apiDuration = Date.now() - apiStartTime

        logger.info(LogCategory.RESEARCH, 'query_apis', 'All API queries completed', {
            duration: apiDuration,
            results: {
                nvd: cves.status === 'fulfilled' ? 'success' : 'failed',
                cisa: exploited.status === 'fulfilled' ? 'success' : 'failed',
                github: githubCves.status === 'fulfilled' ? 'success' : 'failed',
                mitre: mitreTechniques.status === 'fulfilled' ? 'success' : 'failed',
                rss: rssResults.status === 'fulfilled' ? 'success' : 'failed',
            },
        })

        // Process NVD CVEs
        let allCVEs: CVE[] = []
        if (cves.status === 'fulfilled') {
            allCVEs = cves.value
            logger.debug(LogCategory.RESEARCH, 'process_results', 'NVD CVEs processed', {
                data: { count: allCVEs.length },
            })
        } else {
            logger.warn(LogCategory.RESEARCH, 'process_results', 'NVD API failed', {
                error: cves.reason instanceof Error ? cves.reason : new Error(String(cves.reason)),
            })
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
            logger.debug(LogCategory.RESEARCH, 'process_results', 'CISA KEV processed', {
                data: { exploitedCount: exploitedCVEs.length },
            })
        } else {
            logger.warn(LogCategory.RESEARCH, 'process_results', 'CISA KEV API failed', {
                error: exploited.reason instanceof Error ? exploited.reason : new Error(String(exploited.reason)),
            })
        }

        // Process GitHub Advisories
        if (githubCves.status === 'fulfilled') {
            // Merge GitHub CVEs with NVD CVEs (deduplicate by CVE ID)
            const existingCveIds = new Set(allCVEs.map(c => c.cve))
            const beforeCount = allCVEs.length
            for (const githubCve of githubCves.value) {
                if (!existingCveIds.has(githubCve.cve)) {
                    allCVEs.push(githubCve)
                    existingCveIds.add(githubCve.cve)
                }
            }
            logger.debug(LogCategory.RESEARCH, 'process_results', 'GitHub Advisories processed', {
                data: { added: allCVEs.length - beforeCount },
            })
        } else {
            logger.warn(LogCategory.RESEARCH, 'process_results', 'GitHub Advisories API failed', {
                error: githubCves.reason instanceof Error ? githubCves.reason : new Error(String(githubCves.reason)),
            })
        }

        // Process MITRE techniques
        let processedMITRETechniques: Array<{ id: string; name: string; tactics?: string[] }> = []
        if (mitreTechniques.status === 'fulfilled' && Array.isArray(mitreTechniques.value)) {
            // Type assertion is safe here because we know the structure from queryMITREAttack
            processedMITRETechniques = mitreTechniques.value.map((tech) => ({
                id: tech.id,
                name: tech.name,
                tactics: tech.tactics || [],
            }))
            logger.debug(LogCategory.RESEARCH, 'process_results', 'MITRE ATT&CK processed', {
                data: { count: processedMITRETechniques.length },
            })
        } else {
            logger.warn(LogCategory.RESEARCH, 'process_results', 'MITRE ATT&CK API failed', {
                error: mitreTechniques.reason instanceof Error ? mitreTechniques.reason : new Error(String(mitreTechniques.reason)),
            })
        }

        // Process RSS results
        const allResults: ResearchResult[] = []
        if (rssResults.status === 'fulfilled' && Array.isArray(rssResults.value)) {
            allResults.push(...rssResults.value)
            logger.debug(LogCategory.RESEARCH, 'process_results', 'RSS Feeds processed', {
                data: { count: allResults.length },
            })
        } else {
            logger.warn(LogCategory.RESEARCH, 'process_results', 'RSS Feeds failed', {
                error: rssResults.reason instanceof Error ? rssResults.reason : new Error(String(rssResults.reason)),
            })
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
        const summary = buildSummary(sortedCVEs, incidents, allResults, mitreTechniques) // Pass PromiseSettledResult for buildSummary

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
        // Declare validated early so it can be used in logging
        let validated: ValidatedInformation | null = null
        
        logger.info(LogCategory.RESEARCH, 'process_agents', 'Starting processing agents', {
            data: {
                rawVulnerabilitiesCount: rawVulnerabilities.length,
                incidentsCount: incidents.length,
                resultsCount: allResults.length,
            },
        })
        
        const agentsStartTime = Date.now()
        try {
            // Step 1: Vulnerability Extractor (pass existing CVEs to avoid duplicate API calls)
            logger.debug(LogCategory.RESEARCH, 'process_agents', 'Running vulnerability extractor')
            const extractedVulnerabilities = await extractVulnerabilities(
                combinedText,
                sortedCVEs, // Pass existing CVEs to avoid duplicate NVD calls
                exploitedCVEs // Pass exploited CVEs to avoid duplicate CISA KEV calls
            )
            const vulnerabilities = extractedVulnerabilities.length > 0 
                ? extractedVulnerabilities 
                : rawVulnerabilities
            logger.debug(LogCategory.RESEARCH, 'process_agents', 'Vulnerability extraction completed', {
                data: { count: vulnerabilities.length },
            })

            // Step 2: Attack Structure Analyzer (pass existing MITRE techniques to avoid duplicate API calls)
            logger.debug(LogCategory.RESEARCH, 'process_agents', 'Running attack structure analyzer')
            const primaryVuln = vulnerabilities[0]
            const attackStructure = await analyzeAttackStructure(
                combinedText,
                primaryVuln ? { attackVectors: primaryVuln.attackVectors } : undefined,
                processedMITRETechniques // Pass existing MITRE techniques to avoid duplicate API calls
            )
            logger.debug(LogCategory.RESEARCH, 'process_agents', 'Attack structure analysis completed')

            // Step 3: Resolution Extractor
            logger.debug(LogCategory.RESEARCH, 'process_agents', 'Running resolution extractor')
            const resolution = await extractResolution(combinedText)
            logger.debug(LogCategory.RESEARCH, 'process_agents', 'Resolution extraction completed')

            // Step 4: Context Enricher
            logger.debug(LogCategory.RESEARCH, 'process_agents', 'Running context enricher')
            const context = await enrichContext(
                combinedText,
                primaryVuln,
                attackStructure
            )
            logger.debug(LogCategory.RESEARCH, 'process_agents', 'Context enrichment completed')

            // Step 5: Information Validator (pass existing CVEs to avoid duplicate API calls)
            logger.debug(LogCategory.RESEARCH, 'process_agents', 'Running information validator')
            validated = await validateInformation(
                vulnerabilities,
                attackStructure,
                resolution,
                context,
                allSources,
                sortedCVEs // Pass existing CVEs to avoid duplicate NVD calls
            )
            const agentsDuration = Date.now() - agentsStartTime
            logger.info(LogCategory.RESEARCH, 'process_agents', 'All processing agents completed', {
                duration: agentsDuration,
                data: { hasValidated: !!validated },
            })
        } catch (error) {
            const agentsDuration = Date.now() - agentsStartTime
            logger.error(LogCategory.RESEARCH, 'process_agents', 'Error in processing agents', {
                duration: agentsDuration,
                error: error instanceof Error ? error : new Error(String(error)),
            })
            // Continue with raw data if processing fails
        }

        // Calculate processing time after all operations
        const processingTime = Date.now() - startTime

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
            logger.warn(LogCategory.RESEARCH, 'cache_research', 'Failed to cache research result', {
                error: error instanceof Error ? error : new Error(String(error)),
            })
        })

        logger.info(LogCategory.RESEARCH, 'perform_research', 'Research completed successfully', {
            duration: processingTime,
            data: {
                vulnerabilitiesCount: result.vulnerabilities.length,
                incidentsCount: result.incidents.length,
                validated: !!result.validated,
            },
        })

        return result
    } catch (error) {
        const processingTime = Date.now() - startTime
        logger.error(LogCategory.RESEARCH, 'perform_research', 'Research failed', {
            duration: processingTime,
            error: error instanceof Error ? error : new Error(String(error)),
        })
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
