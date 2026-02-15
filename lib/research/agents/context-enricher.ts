/**
 * Context Enricher Agent
 * 
 * Enriches vulnerability and attack information with technical context,
 * real-world examples, impact analysis, and event timelines.
 */

import type { EnrichedContext, EventTimelineItem, VulnerabilityInfo, AttackStructure } from '@/types/research'

// Keywords for root cause analysis
const ROOT_CAUSE_KEYWORDS = [
    'root cause', 'cause', 'due to', 'because', 'result of',
    'caused by', 'originated from', 'stem from', 'arise from'
]

// Keywords for attack mechanism
const ATTACK_MECHANISM_KEYWORDS = [
    'mechanism', 'how', 'method', 'technique', 'approach',
    'exploit', 'attack vector', 'vulnerability', 'weakness'
]

// Keywords for impact
const BUSINESS_IMPACT_KEYWORDS = [
    'business', 'revenue', 'customer', 'reputation', 'brand',
    'financial', 'cost', 'loss', 'downtime', 'service disruption'
]

const TECHNICAL_IMPACT_KEYWORDS = [
    'system', 'server', 'database', 'network', 'infrastructure',
    'performance', 'availability', 'data', 'access', 'security'
]

const USER_IMPACT_KEYWORDS = [
    'user', 'customer', 'employee', 'end user', 'affected',
    'impact', 'experience', 'access', 'service'
]

// Timeline event keywords
const TIMELINE_KEYWORDS = {
    discovery: ['discovered', 'found', 'identified', 'detected', 'reported'],
    disclosure: ['disclosed', 'announced', 'public', 'released', 'published'],
    exploitation: ['exploited', 'attacked', 'breached', 'compromised', 'used'],
    patching: ['patched', 'fixed', 'resolved', 'remediated', 'updated']
}

/**
 * Extract root cause from text
 */
function extractRootCause(text: string): string {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)

    for (const sentence of sentences) {
        const lower = sentence.toLowerCase()
        if (ROOT_CAUSE_KEYWORDS.some(keyword => lower.includes(keyword))) {
            // Try to extract the cause
            const causeMatch = sentence.match(/[^.!?]*(?:root cause|cause|due to|because)[^.!?]*/i)
            if (causeMatch) {
                return causeMatch[0].trim().substring(0, 500)
            }
        }
    }

    // Fallback: look for technical explanations
    const technicalSentences = sentences.filter(s =>
        /vulnerability|weakness|flaw|bug|error|issue/i.test(s)
    )

    if (technicalSentences.length > 0) {
        return technicalSentences[0].trim().substring(0, 500)
    }

    return 'Root cause analysis pending'
}

/**
 * Extract attack mechanism from text
 */
function extractAttackMechanism(text: string): string {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)

    for (const sentence of sentences) {
        const lower = sentence.toLowerCase()
        if (ATTACK_MECHANISM_KEYWORDS.some(keyword => lower.includes(keyword))) {
            // Try to extract the mechanism description
            const mechanismMatch = sentence.match(/[^.!?]*(?:mechanism|how|method|technique|exploit)[^.!?]*/i)
            if (mechanismMatch) {
                return mechanismMatch[0].trim().substring(0, 500)
            }
        }
    }

    // Fallback: look for attack descriptions
    const attackSentences = sentences.filter(s =>
        /attack|exploit|breach|compromise|access/i.test(s)
    )

    if (attackSentences.length > 0) {
        return attackSentences[0].trim().substring(0, 500)
    }

    return 'Attack mechanism analysis pending'
}

/**
 * Extract business impact from text
 */
function extractBusinessImpact(text: string): string {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)

    for (const sentence of sentences) {
        const lower = sentence.toLowerCase()
        if (BUSINESS_IMPACT_KEYWORDS.some(keyword => lower.includes(keyword))) {
            return sentence.trim().substring(0, 500)
        }
    }

    return 'Business impact assessment pending'
}

/**
 * Extract technical impact from text
 */
function extractTechnicalImpact(text: string): string {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)

    for (const sentence of sentences) {
        const lower = sentence.toLowerCase()
        if (TECHNICAL_IMPACT_KEYWORDS.some(keyword => lower.includes(keyword))) {
            return sentence.trim().substring(0, 500)
        }
    }

    return 'Technical impact assessment pending'
}

/**
 * Extract user impact from text
 */
function extractUserImpact(text: string): string {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)

    for (const sentence of sentences) {
        const lower = sentence.toLowerCase()
        if (USER_IMPACT_KEYWORDS.some(keyword => lower.includes(keyword))) {
            return sentence.trim().substring(0, 500)
        }
    }

    return 'User impact assessment pending'
}

/**
 * Extract similar incidents from text
 */
function extractSimilarIncidents(text: string): string[] {
    const incidents: string[] = []
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)

    const incidentKeywords = [
        'similar', 'related', 'previous', 'earlier', 'other',
        'incident', 'breach', 'attack', 'case', 'example'
    ]

    for (const sentence of sentences) {
        const lower = sentence.toLowerCase()
        if (incidentKeywords.some(keyword => lower.includes(keyword))) {
            const incident = sentence.trim().substring(0, 300)
            if (incident.length > 30) {
                incidents.push(incident)
            }
        }
    }

    return [...new Set(incidents)].slice(0, 5) // Limit to 5
}

/**
 * Build event timeline from text
 */
function buildEventTimeline(text: string): EventTimelineItem[] {
    const timeline: EventTimelineItem[] = []
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)

    // Date pattern
    const datePattern = /\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4}/

    for (const sentence of sentences) {
        const dateMatch = sentence.match(datePattern)
        if (dateMatch) {
            const date = dateMatch[0]
            const lower = sentence.toLowerCase()

            // Determine event type
            let event = 'Event'
            let eventType: 'discovery' | 'disclosure' | 'exploitation' | 'patching' | null = null

            for (const [type, keywords] of Object.entries(TIMELINE_KEYWORDS)) {
                if (keywords.some(keyword => lower.includes(keyword))) {
                    eventType = type as 'discovery' | 'disclosure' | 'exploitation' | 'patching'
                    event = type.charAt(0).toUpperCase() + type.slice(1)
                    break
                }
            }

            if (eventType) {
                timeline.push({
                    date: normalizeDate(date),
                    event,
                    description: sentence.trim().substring(0, 300),
                    source: extractURL(sentence) || ''
                })
            }
        }
    }

    // Sort by date
    timeline.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

    return timeline
}

/**
 * Normalize date format to ISO string
 */
function normalizeDate(dateStr: string): string {
    try {
        const date = new Date(dateStr)
        if (!isNaN(date.getTime())) {
            return date.toISOString()
        }
    } catch {
        // Continue
    }

    return new Date().toISOString()
}

/**
 * Extract URL from text
 */
function extractURL(text: string): string {
    const urlPattern = /https?:\/\/[^\s]+/i
    const match = text.match(urlPattern)
    return match ? match[0] : ''
}

/**
 * Enrich context with additional information
 * 
 * @param text - Text containing vulnerability and attack information
 * @param vulnerabilityInfo - Optional vulnerability information
 * @param attackStructure - Optional attack structure information
 * @returns EnrichedContext
 */
export async function enrichContext(
    text: string,
    vulnerabilityInfo?: VulnerabilityInfo,
    attackStructure?: AttackStructure
): Promise<EnrichedContext> {
    const rootCause = extractRootCause(text)
    const attackMechanism = extractAttackMechanism(text)
    const businessImpact = extractBusinessImpact(text)
    const technicalImpact = extractTechnicalImpact(text)
    const userImpact = extractUserImpact(text)
    const similarIncidents = extractSimilarIncidents(text)
    const eventTimeline = buildEventTimeline(text)

    // Extract affected components from vulnerability info if available
    const affectedComponents = vulnerabilityInfo?.affectedSystems || []

    // Extract attack surface from attack structure if available
    const attackSurface = attackStructure
        ? `${attackStructure.initialAccess} via ${attackStructure.mitreTechniques.join(', ')}`
        : 'Attack surface analysis pending'

    return {
        rootCause,
        attackMechanism,
        similarIncidents,
        businessImpact,
        technicalImpact,
        userImpact,
        eventTimeline
    }
}
