/**
 * Attack Structure Analyzer Agent
 * 
 * Analyzes and structures how an attack occurred by identifying attack techniques,
 * mapping them to MITRE ATT&CK, and constructing an attack chain.
 */

import type { AttackStructure, AttackStep } from '@/types/research'
import { queryMITREAttack, getMITRETactics, getMITRETechnique } from '../mitre-attack'

// MITRE ATT&CK Tactics mapping
const MITRE_TACTICS = [
    'initial-access',
    'execution',
    'persistence',
    'privilege-escalation',
    'defense-evasion',
    'credential-access',
    'discovery',
    'lateral-movement',
    'collection',
    'exfiltration',
    'command-and-control',
    'impact'
] as const

// Keywords for each tactic
const TACTIC_KEYWORDS: Record<string, string[]> = {
    'initial-access': [
        'phishing', 'spear phishing', 'drive-by', 'exploit', 'breach',
        'initial access', 'entry point', 'attack vector', 'compromise'
    ],
    'execution': [
        'execute', 'run', 'launch', 'command', 'script', 'payload',
        'malware', 'code execution', 'remote execution'
    ],
    'persistence': [
        'persist', 'maintain', 'backdoor', 'implant', 'survive reboot',
        'startup', 'scheduled task', 'service', 'registry'
    ],
    'privilege-escalation': [
        'escalate', 'privilege', 'admin', 'root', 'sudo', 'elevate',
        'bypass', 'exploit', 'vulnerability'
    ],
    'defense-evasion': [
        'evade', 'bypass', 'disable', 'antivirus', 'firewall', 'detection',
        'stealth', 'hide', 'obfuscate', 'encrypt'
    ],
    'credential-access': [
        'credential', 'password', 'hash', 'token', 'key', 'steal',
        'dump', 'extract', 'harvest', 'keylogger'
    ],
    'discovery': [
        'discover', 'enumerate', 'scan', 'probe', 'reconnaissance',
        'information gathering', 'system information', 'network mapping'
    ],
    'lateral-movement': [
        'lateral', 'move', 'pivot', 'propagate', 'spread', 'network',
        'remote', 'ssh', 'rdp', 'smb', 'wmi'
    ],
    'collection': [
        'collect', 'gather', 'steal', 'exfiltrate', 'data', 'files',
        'sensitive', 'credentials', 'intellectual property'
    ],
    'exfiltration': [
        'exfiltrate', 'transfer', 'upload', 'send', 'data', 'files',
        'network', 'dns', 'http', 'ftp', 'cloud storage'
    ],
    'impact': [
        'impact', 'damage', 'destroy', 'delete', 'encrypt', 'ransomware',
        'denial of service', 'dos', 'ddos', 'disrupt', 'manipulate'
    ]
}

// Common attack technique patterns
const TECHNIQUE_PATTERNS: Record<string, RegExp[]> = {
    'T1078': [/valid account/i, /legitimate account/i, /compromised account/i],
    'T1550': [/session/i, /token/i, /reuse/i, /replay/i],
    'T1059': [/command/i, /script/i, /powershell/i, /bash/i],
    'T1055': [/process injection/i, /dll injection/i],
    'T1566': [/phishing/i, /spear phishing/i],
    'T1190': [/exploit/i, /vulnerability/i, /cve/i],
    'T1021': [/remote/i, /rdp/i, /ssh/i, /vnc/i],
    'T1003': [/credential dump/i, /lsass/i, /sam/i],
    'T1048': [/exfiltration/i, /data transfer/i],
    'T1486': [/encrypt/i, /ransomware/i]
}

/**
 * Identify MITRE techniques from text
 * 
 * @param text - Text to analyze
 * @param existingMITRETechniques - Optional array of MITRE techniques already obtained (to avoid duplicate calls)
 */
async function identifyTechniques(
    text: string,
    existingMITRETechniques?: Array<{ id: string; name: string; tactics?: string[] }>
): Promise<string[]> {
    const techniques: string[] = []
    const lowerText = text.toLowerCase()

    // Check pattern matches
    for (const [techniqueId, patterns] of Object.entries(TECHNIQUE_PATTERNS)) {
        for (const pattern of patterns) {
            if (pattern.test(lowerText)) {
                techniques.push(techniqueId)
                break
            }
        }
    }

    // Use existing MITRE techniques if provided (avoid duplicate API call)
    if (existingMITRETechniques && existingMITRETechniques.length > 0) {
        for (const technique of existingMITRETechniques) {
            if (!techniques.includes(technique.id)) {
                techniques.push(technique.id)
            }
        }
    } else {
        // Query MITRE API for additional techniques (fallback if not provided)
        try {
            const mitreResults = await queryMITREAttack({
                topic: text.substring(0, 200), // Use first 200 chars as topic
                keywords: extractKeywords(text),
                maxResults: 10
            })

            for (const technique of mitreResults) {
                if (!techniques.includes(technique.id)) {
                    techniques.push(technique.id)
                }
            }
        } catch (error) {
            console.warn('Error querying MITRE API:', error)
        }
    }

    return [...new Set(techniques)]
}

/**
 * Extract keywords from text
 */
function extractKeywords(text: string): string[] {
    const keywords: string[] = []
    const lowerText = text.toLowerCase()

    // Extract common security terms
    const securityTerms = [
        'attack', 'exploit', 'vulnerability', 'breach', 'compromise',
        'malware', 'ransomware', 'phishing', 'credential', 'token',
        'session', 'authentication', 'authorization', 'privilege',
        'escalation', 'lateral', 'movement', 'exfiltration', 'data'
    ]

    for (const term of securityTerms) {
        if (lowerText.includes(term)) {
            keywords.push(term)
        }
    }

    return [...new Set(keywords)]
}

/**
 * Map techniques to tactics
 */
async function mapTechniquesToTactics(techniqueIds: string[]): Promise<string[]> {
    const tactics: string[] = []

    for (const techniqueId of techniqueIds) {
        try {
            const technique = await getMITRETechnique(techniqueId)
            if (technique && technique.tactics) {
                tactics.push(...technique.tactics)
            }
        } catch (error) {
            console.warn(`Error fetching technique ${techniqueId}:`, error)
        }
    }

    return [...new Set(tactics)]
}

/**
 * Identify tactics from text
 */
function identifyTactics(text: string): string[] {
    const tactics: string[] = []
    const lowerText = text.toLowerCase()

    for (const [tactic, keywords] of Object.entries(TACTIC_KEYWORDS)) {
        for (const keyword of keywords) {
            if (lowerText.includes(keyword)) {
                tactics.push(tactic)
                break
            }
        }
    }

    return [...new Set(tactics)]
}

/**
 * Build attack chain from text
 */
async function buildAttackChain(
    text: string,
    techniques: string[]
): Promise<AttackStep[]> {
    const steps: AttackStep[] = []
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)

    let stepNumber = 1

    // Try to identify steps chronologically
    for (let i = 0; i < sentences.length && stepNumber <= 10; i++) {
        const sentence = sentences[i].trim()

        // Check if sentence describes an attack step
        if (isAttackStep(sentence)) {
            // Try to find a technique ID in the sentence
            let technique = 'T0000' // Unknown

            for (const techId of techniques) {
                try {
                    const tech = await getMITRETechnique(techId)
                    if (tech && sentence.toLowerCase().includes(tech.name.toLowerCase())) {
                        technique = techId
                        break
                    }
                } catch {
                    // Continue
                }
            }

            // If no technique found, try pattern matching
            if (technique === 'T0000') {
                for (const [techId, patterns] of Object.entries(TECHNIQUE_PATTERNS)) {
                    for (const pattern of patterns) {
                        if (pattern.test(sentence)) {
                            technique = techId
                            break
                        }
                    }
                    if (technique !== 'T0000') break
                }
            }

            steps.push({
                step: stepNumber++,
                technique,
                description: sentence.substring(0, 200),
                evidence: sentence
            })
        }
    }

    // If no steps found, create at least one
    if (steps.length === 0) {
        steps.push({
            step: 1,
            technique: techniques[0] || 'T0000',
            description: extractInitialAccess(text) || 'Attack initiated',
            evidence: text.substring(0, 300)
        })
    }

    return steps
}

/**
 * Check if sentence describes an attack step
 */
function isAttackStep(sentence: string): boolean {
    const lower = sentence.toLowerCase()
    const stepIndicators = [
        'then', 'next', 'after', 'subsequently', 'followed by',
        'first', 'second', 'third', 'initially', 'finally',
        'step', 'phase', 'stage', 'process'
    ]

    return stepIndicators.some(indicator => lower.includes(indicator)) ||
        /attack|exploit|compromise|breach|access|execute/i.test(lower)
}

/**
 * Extract initial access method
 */
function extractInitialAccess(text: string): string | null {
    const lower = text.toLowerCase()
    const accessPatterns = [
        /phishing/i,
        /exploit/i,
        /vulnerability/i,
        /breach/i,
        /compromise/i,
        /unauthorized access/i,
        /session token/i,
        /credential/i
    ]

    for (const pattern of accessPatterns) {
        const match = text.match(new RegExp(`[^.!?]*${pattern.source}[^.!?]*`, 'i'))
        if (match) {
            return match[0].trim()
        }
    }

    // Fallback: first sentence
    const firstSentence = text.split(/[.!?]/)[0]?.trim()
    if (firstSentence && firstSentence.length > 20) {
        return firstSentence
    }

    return null
}

/**
 * Analyze attack structure from text
 * 
 * @param text - Text describing the attack
 * @param vulnerabilityInfo - Optional vulnerability information for context
 * @param existingMITRETechniques - Optional array of MITRE techniques already obtained (to avoid duplicate calls)
 * @returns AttackStructure
 */
export async function analyzeAttackStructure(
    text: string,
    vulnerabilityInfo?: { attackVectors?: string[] },
    existingMITRETechniques?: Array<{ id: string; name: string; tactics?: string[] }>
): Promise<AttackStructure> {
    // Identify techniques (use existing if provided)
    const techniques = await identifyTechniques(text, existingMITRETechniques)

    // Map techniques to tactics
    const tacticsFromTechniques = await mapTechniquesToTactics(techniques)

    // Identify tactics from text
    const tacticsFromText = identifyTactics(text)

    // Combine tactics
    const allTactics = [...new Set([...tacticsFromTechniques, ...tacticsFromText])]

    // Build attack chain
    const attackChain = await buildAttackChain(text, techniques)

    // Extract initial access
    const initialAccess = extractInitialAccess(text) || 'Unknown'

    // Categorize techniques by tactic
    const categorized: Record<string, string[]> = {
        'initial-access': [],
        'execution': [],
        'persistence': [],
        'privilege-escalation': [],
        'defense-evasion': [],
        'credential-access': [],
        'discovery': [],
        'lateral-movement': [],
        'collection': [],
        'exfiltration': [],
        'impact': []
    }

    // Map techniques to their tactics
    for (const techniqueId of techniques) {
        try {
            const technique = await getMITRETechnique(techniqueId)
            if (technique && technique.tactics) {
                for (const tactic of technique.tactics) {
                    const normalizedTactic = tactic.toLowerCase().replace(/\s+/g, '-')
                    if (categorized[normalizedTactic]) {
                        categorized[normalizedTactic].push(techniqueId)
                    }
                }
            }
        } catch {
            // Continue
        }
    }

    // Use attack vectors from vulnerability info if available
    const attackVectors = vulnerabilityInfo?.attackVectors || []

    return {
        initialAccess,
        execution: categorized['execution'] || attackVectors.filter(v =>
            /execute|run|launch|command/i.test(v)
        ),
        persistence: categorized['persistence'] || [],
        privilegeEscalation: categorized['privilege-escalation'] || attackVectors.filter(v =>
            /escalat|privilege|admin|root/i.test(v)
        ),
        defenseEvasion: categorized['defense-evasion'] || [],
        credentialAccess: categorized['credential-access'] || attackVectors.filter(v =>
            /credential|password|token|key/i.test(v)
        ),
        discovery: categorized['discovery'] || [],
        lateralMovement: categorized['lateral-movement'] || [],
        collection: categorized['collection'] || [],
        exfiltration: categorized['exfiltration'] || [],
        impact: categorized['impact'] || [],
        mitreTechniques: techniques,
        mitreTactics: allTactics,
        attackChain
    }
}
