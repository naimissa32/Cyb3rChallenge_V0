/**
 * Information Validator Agent
 * 
 * Validates and verifies all extracted information by cross-referencing sources,
 * verifying CVEs, and calculating credibility scores.
 */

import type { ValidatedInformation, VulnerabilityInfo, AttackStructure, ResolutionInfo, EnrichedContext } from '@/types/research'
import { queryNVD } from '../nvd-api'
import { queryCISAKEV } from '../cisa-kev'

/**
 * Verify CVE exists in NVD
 * 
 * @param cve - CVE ID to verify
 * @param existingCVEs - Optional array of CVEs already obtained (to avoid duplicate calls)
 */
async function verifyCVE(
    cve: string,
    existingCVEs?: Array<{ cve: string }>
): Promise<boolean> {
    // Check in existing CVEs first (avoid duplicate API call)
    if (existingCVEs) {
        const found = existingCVEs.find(c => c.cve === cve)
        if (found) {
            return true
        }
    }

    // Fallback: query NVD API if not found in existing data
    try {
        const results = await queryNVD({
            topic: cve,
            keywords: [cve],
            maxResults: 1
        })

        return results.length > 0 && results[0].cve === cve
    } catch (error) {
        console.warn(`Error verifying CVE ${cve}:`, error)
        return false
    }
}

/**
 * Check if CVE is cross-referenced in multiple sources
 */
function checkCrossReference(
    cve: string,
    sources: string[]
): boolean {
    // Count how many sources mention this CVE
    const mentions = sources.filter(source =>
        source.toLowerCase().includes(cve.toLowerCase())
    )

    return mentions.length >= 2 // At least 2 sources mention it
}

/**
 * Calculate technical accuracy score
 */
function calculateTechnicalAccuracy(
    vulnerability: VulnerabilityInfo,
    sources: string[]
): number {
    let score = 0
    let maxScore = 0

    // CVE exists (20 points)
    maxScore += 20
    if (vulnerability.cve !== 'UNKNOWN') {
        score += 20
    }

    // Severity is known (15 points)
    maxScore += 15
    if (vulnerability.severity !== 'NONE') {
        score += 15
    }

    // CVSS score is available (15 points)
    maxScore += 15
    if (vulnerability.cvssScore > 0) {
        score += 15
    }

    // Affected systems identified (15 points)
    maxScore += 15
    if (vulnerability.affectedSystems.length > 0) {
        score += 15
    }

    // Attack vectors identified (15 points)
    maxScore += 15
    if (vulnerability.attackVectors.length > 0) {
        score += 15
    }

    // References available (10 points)
    maxScore += 10
    if (vulnerability.references.length > 0) {
        score += 10
    }

    // Multiple sources (10 points)
    maxScore += 10
    if (sources.length >= 2) {
        score += 10
    }

    // Cross-referenced (5 points)
    maxScore += 5
    if (checkCrossReference(vulnerability.cve, sources)) {
        score += 5
    }

    return Math.round((score / maxScore) * 100)
}

/**
 * Calculate credibility score
 */
function calculateCredibilityScore(
    vulnerability: VulnerabilityInfo,
    sources: string[]
): number {
    let score = 0
    let maxScore = 0

    // Official sources (NVD, CISA) (40 points)
    maxScore += 40
    const officialSources = sources.filter(source =>
        /nvd\.nist|cisagov|mitre\.org|github\.com/i.test(source)
    )
    if (officialSources.length > 0) {
        score += 40
    }

    // Multiple sources (30 points)
    maxScore += 30
    if (sources.length >= 3) {
        score += 30
    } else if (sources.length >= 2) {
        score += 20
    } else if (sources.length >= 1) {
        score += 10
    }

    // CVE verified (20 points)
    maxScore += 20
    if (vulnerability.cve !== 'UNKNOWN') {
        score += 20
    }

    // Exploitability known (10 points)
    maxScore += 10
    if (vulnerability.exploitability !== 'unknown') {
        score += 10
    }

    return Math.round((score / maxScore) * 100)
}

/**
 * Calculate completeness score
 */
function calculateCompleteness(
    vulnerability: VulnerabilityInfo,
    attackStructure: AttackStructure,
    resolution: ResolutionInfo,
    context: EnrichedContext
): number {
    let score = 0
    let maxScore = 0

    // Vulnerability info complete (25 points)
    maxScore += 25
    if (vulnerability.cve !== 'UNKNOWN' &&
        vulnerability.severity !== 'NONE' &&
        vulnerability.cvssScore > 0 &&
        vulnerability.affectedSystems.length > 0) {
        score += 25
    }

    // Attack structure complete (25 points)
    maxScore += 25
    if (attackStructure.initialAccess !== 'Unknown' &&
        attackStructure.mitreTechniques.length > 0 &&
        attackStructure.attackChain.length > 0) {
        score += 25
    }

    // Resolution info complete (25 points)
    maxScore += 25
    if (resolution.patches.length > 0 ||
        resolution.mitigations.length > 0 ||
        resolution.workarounds.length > 0) {
        score += 25
    }

    // Context complete (25 points)
    maxScore += 25
    if (context.rootCause !== 'Root cause analysis pending' &&
        context.attackMechanism !== 'Attack mechanism analysis pending' &&
        context.eventTimeline.length > 0) {
        score += 25
    }

    return Math.round((score / maxScore) * 100)
}

/**
 * Validate and verify all extracted information
 * 
 * @param vulnerabilities - Extracted vulnerability information
 * @param attackStructure - Extracted attack structure
 * @param resolution - Extracted resolution information
 * @param context - Enriched context
 * @param sources - Source URLs used in research
 * @param existingCVEs - Optional array of CVEs already obtained (to avoid duplicate calls)
 * @returns ValidatedInformation
 */
export async function validateInformation(
    vulnerabilities: VulnerabilityInfo[],
    attackStructure: AttackStructure,
    resolution: ResolutionInfo,
    context: EnrichedContext,
    sources: string[],
    existingCVEs?: Array<{ cve: string }>
): Promise<ValidatedInformation> {
    // Verify CVEs (use existing data if provided)
    const cveVerified = await Promise.all(
        vulnerabilities.map(v =>
            v.cve !== 'UNKNOWN' ? verifyCVE(v.cve, existingCVEs) : Promise.resolve(false)
        )
    )

    const allCVEsVerified = cveVerified.every(verified => verified)

    // Check cross-referencing
    const crossReferenced = vulnerabilities.some(v =>
        checkCrossReference(v.cve, sources)
    )

    // Calculate scores
    const primaryVulnerability = vulnerabilities[0] || {
        cve: 'UNKNOWN',
        title: '',
        severity: 'NONE' as const,
        cvssScore: 0,
        affectedSystems: [],
        attackVectors: [],
        description: '',
        published: '',
        references: [],
        exploitability: 'unknown' as const
    }

    const technicalAccuracy = calculateTechnicalAccuracy(primaryVulnerability, sources)
    const credibilityScore = calculateCredibilityScore(primaryVulnerability, sources)
    const completeness = calculateCompleteness(
        primaryVulnerability,
        attackStructure,
        resolution,
        context
    )

    return {
        vulnerabilities,
        attackStructure,
        resolution,
        context,
        credibilityScore: Math.round((technicalAccuracy + credibilityScore + completeness) / 3),
        sources: [...new Set(sources)],
        validatedAt: new Date().toISOString()
    }
}
