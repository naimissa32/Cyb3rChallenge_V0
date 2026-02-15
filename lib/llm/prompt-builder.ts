/**
 * Prompt Builder
 * 
 * Constructs enriched prompts for LLM challenge generation with:
 * - System prompt (role as cybersecurity expert)
 * - Research context (CVEs, incidents, MITRE techniques)
 * - User requirements (topic, focus, audience, format)
 * - Instructions (challenge structure, JSON format)
 * - Examples (few-shot examples of well-formed challenges)
 */

import type { ValidatedInformation } from '@/types/research'

export interface UserParams {
  topic: string
  focus?: string
  audience?: string
  questionCount?: number
  includeCommands?: boolean
  warRoomMode?: boolean
}

/**
 * Build enriched prompt for challenge generation
 * 
 * @param userParams - User requirements
 * @param researchData - Validated research information
 * @returns Complete prompt string
 */
export function buildChallengePrompt(
  userParams: UserParams,
  researchData: ValidatedInformation
): string {
  const systemPrompt = buildSystemPrompt()
  const contextSection = buildContextSection(researchData)
  const userRequestSection = buildUserRequestSection(userParams)
  const instructionsSection = buildInstructionsSection(userParams)
  const examplesSection = buildExamplesSection()

  return `${systemPrompt}

${contextSection}

${userRequestSection}

${instructionsSection}

${examplesSection}`
}

/**
 * Build system prompt
 */
function buildSystemPrompt(): string {
  return `You are an expert cybersecurity trainer creating realistic, educational security challenges based on current threats and vulnerabilities.

Your challenges must be:
- Technically accurate and based on real-world scenarios
- Educational with detailed explanations
- Appropriate for the target audience level
- Engaging and realistic (War Room style)
- Based on recent vulnerabilities and incidents
- Narratively coherent (each question builds on the previous one)

You have access to current vulnerability data, security incidents, and attack techniques. Use this information to create challenges that reflect the actual threat landscape.`
}

/**
 * Build research context section
 */
function buildContextSection(researchData: ValidatedInformation): string {
  const sections: string[] = []

  // CVEs
  if (researchData.vulnerabilities.length > 0) {
    sections.push(`## Critical CVEs Found:
${researchData.vulnerabilities.slice(0, 5).map(v => `
- **${v.cve}** (${v.severity}, CVSS ${v.cvssScore}): ${v.title}
  Published: ${v.published}
  Description: ${v.description.substring(0, 200)}...
  Affected Systems: ${v.affectedSystems.join(', ')}
  Attack Vectors: ${v.attackVectors.join(', ')}
  Exploitability: ${v.exploitability}
  References: ${v.references.slice(0, 3).join(', ')}
`).join('\n')}`)
  }

  // Attack Structure
  if (researchData.attackStructure) {
    const as = researchData.attackStructure
    sections.push(`## Attack Structure Analysis:
- Initial Access: ${as.initialAccess}
- MITRE ATT&CK Techniques: ${as.mitreTechniques.slice(0, 5).join(', ')}
- Attack Chain: ${as.attackChain.length} steps identified
- Impact: ${as.impact.join(', ')}`)
  }

  // Resolution
  if (researchData.resolution) {
    const res = researchData.resolution
    if (res.patches.length > 0) {
      sections.push(`## Available Patches:
${res.patches.slice(0, 3).map(p => `
- ${p.vendor} ${p.product} ${p.version} (${p.releaseDate})
  ${p.description.substring(0, 150)}...
`).join('\n')}`)
    }
    if (res.mitigations.length > 0) {
      sections.push(`## Mitigations:
${res.mitigations.slice(0, 3).map(m => `
- ${m.type}: ${m.description.substring(0, 150)}...
  Effectiveness: ${m.effectiveness}
`).join('\n')}`)
    }
  }

  // Context
  if (researchData.context) {
    const ctx = researchData.context
    sections.push(`## Context Analysis:
- Root Cause: ${ctx.rootCause.substring(0, 200)}...
- Attack Mechanism: ${ctx.attackMechanism.substring(0, 200)}...
- Business Impact: ${ctx.businessImpact.substring(0, 150)}...
- Technical Impact: ${ctx.technicalImpact.substring(0, 150)}...`)
  }

  // Sources
  if (researchData.sources.length > 0) {
    sections.push(`## Research Sources:
${researchData.sources.slice(0, 10).map(s => `- ${s}`).join('\n')}`)
  }

  return sections.join('\n\n')
}

/**
 * Build user request section
 */
function buildUserRequestSection(userParams: UserParams): string {
  return `## User Request

Topic: ${userParams.topic}
Focus: ${userParams.focus || 'General security awareness'}
Audience: ${userParams.audience || 'mid-level'}
Question Count: ${userParams.questionCount || 5}
Include CLI Commands: ${userParams.includeCommands ? 'Yes' : 'No'}
War Room Mode: ${userParams.warRoomMode ? 'Yes' : 'No'}`
}

/**
 * Build instructions section
 */
function buildInstructionsSection(userParams: UserParams): string {
  const questionCount = userParams.questionCount || 5
  const includeCommands = userParams.includeCommands || false
  const warRoomMode = userParams.warRoomMode || false

  return `## Challenge Generation Instructions

Generate a cybersecurity challenge with the following structure:

1. **Title**: Clear, descriptive title that reflects the scenario (e.g., "AWS IAM Privilege Escalation via Okta Session Replay")

2. **Scenario**: ${warRoomMode ? '2-3 paragraphs describing a realistic incident scenario in War Room style. Make it feel like a real security incident that the user needs to respond to. Include urgency, context, and realistic details.' : '2-3 paragraphs describing a realistic incident scenario based on the research data above. Make it feel like a real security incident.'}

3. **Questions**: ${questionCount} questions total:
   - Mix of multiple-choice (3-4 options) ${includeCommands ? 'and open-ended (CLI commands)' : ''}
   - Each question should test practical knowledge
   - Questions should build on each other (narrative progression)
   ${includeCommands ? '- For CLI questions, specify the exact command expected' : ''}

4. **For Each Question**:
   - **Question Text**: Clear, contextual question that fits the scenario
   - **Type**: "multiple-choice" or "open-ended"
   - **Options** (if multiple-choice): 3-4 plausible options, only one correct
   - **Correct Answer**: The correct option index (0-based for multiple-choice) or expected command/text (for open-ended)
   - **Explanation**: Detailed explanation (2-3 sentences) explaining:
     * Why the correct answer is right
     * Why other options are wrong (if applicable)
     * Real-world context from the research data
     * Links to relevant CVEs or sources
   - **Sources**: Array of URLs to relevant sources (CVEs, advisories, etc.)

5. **Research Sources**: Include references to the CVEs and incidents used in the challenge

## Output Format

Return a valid JSON object with this exact structure:
{
  "title": "string",
  "scenario": "string (2-3 paragraphs)",
  "questions": [
    {
      "type": "multiple-choice" | "open-ended",
      "text": "string",
      "options": ["option1", "option2", ...] (only for multiple-choice, omit for open-ended),
      "correctAnswer": 0 (for multiple-choice) | "expected command/text" (for open-ended),
      "explanation": "string (2-3 sentences with context)",
      "sources": ["url1", "url2", ...]
    }
  ],
  "researchSources": [
    {"cve": "CVE-2024-12345", "url": "https://..."},
    {"incident": "Title", "url": "https://..."}
  ]
}`
}

/**
 * Build examples section (few-shot learning)
 */
function buildExamplesSection(): string {
  return `## Example Challenge (Reference)

{
  "title": "Okta Session Token Replay Attack",
  "scenario": "Your organization uses Okta for SSO to AWS. Security team detected unusual activity: multiple AWS console logins from unrecognized IP addresses using Okta-federated credentials. The logs show these logins occurred during off-hours and accessed sensitive S3 buckets. Initial investigation suggests session tokens may have been reused after expiration.",
  "questions": [
    {
      "type": "multiple-choice",
      "text": "What is the most likely attack vector in this scenario?",
      "options": [
        "Phishing attack on Okta credentials",
        "Session token replay after expiration (CVE-2024-21887)",
        "SQL injection in Okta database",
        "Man-in-the-middle attack on network"
      ],
      "correctAnswer": 1,
      "explanation": "CVE-2024-21887 describes a vulnerability where Okta session tokens can be reused after expiration, allowing unauthorized access. This matches the scenario where tokens were used after their intended expiration time.",
      "sources": ["https://nvd.nist.gov/vuln/detail/CVE-2024-21887"]
    },
    {
      "type": "open-ended",
      "text": "What AWS CLI command would you use to list recent console logins from CloudTrail?",
      "correctAnswer": "aws cloudtrail lookup-events --lookup-attributes AttributeKey=EventName,AttributeValue=ConsoleLogin --max-results 10",
      "explanation": "CloudTrail logs all AWS API calls including console logins. The lookup-events command with EventName=ConsoleLogin filters for authentication events.",
      "sources": ["https://docs.aws.amazon.com/cli/latest/reference/cloudtrail/lookup-events.html"]
    }
  ],
  "researchSources": [
    {"cve": "CVE-2024-21887", "url": "https://nvd.nist.gov/vuln/detail/CVE-2024-21887"}
  ]
}`
}
