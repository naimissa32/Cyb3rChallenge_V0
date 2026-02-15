/**
 * Challenge Generation Integration Tests
 * 
 * Integration tests for the complete challenge generation flow
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { generateChallenge } from '@/lib/services/ai-llm-specialist'
import type { ValidatedInformation } from '@/types/research'
import type { UserParams } from '@/lib/llm/prompt-builder'

// Mock LLM clients
vi.mock('@/lib/llm/openai-client', () => ({
  generateChallengeWithOpenAI: vi.fn(),
  isOpenAIConfigured: vi.fn(() => true),
}))

vi.mock('@/lib/llm/anthropic-client', () => ({
  generateChallengeWithAnthropic: vi.fn(),
  isAnthropicConfigured: vi.fn(() => false), // Default to false so OpenAI is preferred
}))

vi.mock('@/lib/llm/response-parser', () => ({
  parseChallengeResponse: vi.fn(),
  generateRetryPrompt: vi.fn(),
}))

describe('Challenge Generation Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should generate a complete challenge from user params and research data', async () => {
    const { generateChallengeWithOpenAI } = await import('@/lib/llm/openai-client')
    const { parseChallengeResponse } = await import('@/lib/llm/response-parser')

    const mockLLMResponse = JSON.stringify({
      title: 'AWS IAM Privilege Escalation Challenge',
      scenario: 'A security team discovers suspicious activity...',
      questions: [
        {
          type: 'multiple-choice',
          text: 'What is the most likely attack vector?',
          correctAnswer: 0,
          explanation: 'The attack vector is...',
          sources: ['https://example.com'],
          options: [
            'Privilege escalation',
            'SQL injection',
            'XSS',
            'CSRF',
          ],
        },
      ],
      researchSources: [
        {
          cve: 'CVE-2024-1234',
          url: 'https://example.com/cve',
        },
      ],
    })

    const mockParsedChallenge = {
      title: 'AWS IAM Privilege Escalation Challenge',
      scenario: 'A security team discovers suspicious activity...',
      questions: [
        {
          type: 'multiple-choice' as const,
          text: 'What is the most likely attack vector?',
          correctAnswer: 0,
          explanation: 'The attack vector is...',
          sources: ['https://example.com'],
          options: [
            { text: 'Privilege escalation', order: 0 },
            { text: 'SQL injection', order: 1 },
            { text: 'XSS', order: 2 },
            { text: 'CSRF', order: 3 },
          ],
        },
      ],
      researchSources: [
        {
          cve: 'CVE-2024-1234',
          url: 'https://example.com/cve',
        },
      ],
    }

    ;(generateChallengeWithOpenAI as any).mockResolvedValueOnce(mockLLMResponse)
    ;(parseChallengeResponse as any).mockResolvedValueOnce(mockParsedChallenge)

    const userParams: UserParams = {
      topic: 'AWS IAM',
      focus: 'vulnerabilities',
      audience: 'mid',
      questionCount: 5,
      includeCommands: true,
      warRoomMode: true,
    }

    const researchData: ValidatedInformation = {
      vulnerabilities: [
        {
          cve: 'CVE-2024-1234',
          title: 'Test vulnerability',
          severity: 'HIGH',
          cvssScore: 7.5,
          affectedSystems: [],
          attackVectors: [],
          description: 'Test vulnerability',
          published: '2024-01-01',
          references: ['https://example.com'],
          exploitability: 'unknown',
        },
      ],
      attackStructure: {
        initialAccess: '',
        execution: [],
        persistence: [],
        privilegeEscalation: [],
        defenseEvasion: [],
        credentialAccess: [],
        discovery: [],
        lateralMovement: [],
        collection: [],
        exfiltration: [],
        impact: [],
        mitreTechniques: [],
        mitreTactics: [],
        attackChain: [],
      },
      resolution: {
        patches: [],
        mitigations: [],
        workarounds: [],
        bestPractices: [],
        timeline: [],
      },
      context: {
        rootCause: '',
        attackMechanism: '',
        similarIncidents: [],
        businessImpact: 'High impact',
        technicalImpact: '',
        userImpact: '',
        eventTimeline: [],
      },
      credibilityScore: 80,
      sources: ['https://example.com'],
      validatedAt: new Date().toISOString(),
    }

    const result = await generateChallenge(userParams, researchData, 'auto')

    expect(result.success).toBe(true)
    expect(result.challenge).toBeDefined()
    expect(result.challenge?.title).toBe('AWS IAM Privilege Escalation Challenge')
    expect(result.challenge?.questions.length).toBe(1)
    expect(result.provider).toBe('openai')
  })

  it('should handle LLM generation failures', async () => {
    const { generateChallengeWithOpenAI } = await import('@/lib/llm/openai-client')

    ;(generateChallengeWithOpenAI as any).mockRejectedValueOnce(
      new Error('API Error')
    )

    const userParams: UserParams = {
      topic: 'Test Topic',
    }

    const researchData: ValidatedInformation = {
      vulnerabilities: [],
      attackStructure: {
        initialAccess: '',
        execution: [],
        persistence: [],
        privilegeEscalation: [],
        defenseEvasion: [],
        credentialAccess: [],
        discovery: [],
        lateralMovement: [],
        collection: [],
        exfiltration: [],
        impact: [],
        mitreTechniques: [],
        mitreTactics: [],
        attackChain: [],
      },
      resolution: {
        patches: [],
        mitigations: [],
        workarounds: [],
        bestPractices: [],
        timeline: [],
      },
      context: {
        rootCause: '',
        attackMechanism: '',
        similarIncidents: [],
        businessImpact: '',
        technicalImpact: '',
        userImpact: '',
        eventTimeline: [],
      },
      credibilityScore: 0,
      sources: [],
      validatedAt: new Date().toISOString(),
    }

    const result = await generateChallenge(userParams, researchData, 'auto')

    expect(result.success).toBe(false)
    expect(result.error).toBeDefined()
  })

  it('should fallback to Anthropic if OpenAI fails', async () => {
    const { generateChallengeWithOpenAI } = await import('@/lib/llm/openai-client')
    const { generateChallengeWithAnthropic } = await import('@/lib/llm/anthropic-client')
    const { isAnthropicConfigured } = await import('@/lib/llm/anthropic-client')
    const { isOpenAIConfigured } = await import('@/lib/llm/openai-client')
    const { parseChallengeResponse } = await import('@/lib/llm/response-parser')

    // Mock both providers as configured, but OpenAI will fail
    ;(isOpenAIConfigured as any).mockReturnValue(true)
    ;(isAnthropicConfigured as any).mockReturnValue(true) // Return true for all calls
    
    // Mock OpenAI to fail
    ;(generateChallengeWithOpenAI as any).mockRejectedValueOnce(new Error('OpenAI Error'))

    const mockLLMResponse = JSON.stringify({
      title: 'Test Challenge',
      scenario: 'Test scenario',
      questions: [],
    })

    const mockParsedChallenge = {
      title: 'Test Challenge',
      scenario: 'Test scenario',
      questions: [],
      researchSources: [],
    }

    ;(generateChallengeWithAnthropic as any).mockResolvedValueOnce(mockLLMResponse)
    ;(parseChallengeResponse as any).mockResolvedValueOnce(mockParsedChallenge)

    const userParams: UserParams = {
      topic: 'Test Topic',
    }

    const researchData: ValidatedInformation = {
      vulnerabilities: [],
      attackStructure: {
        initialAccess: '',
        execution: [],
        persistence: [],
        privilegeEscalation: [],
        defenseEvasion: [],
        credentialAccess: [],
        discovery: [],
        lateralMovement: [],
        collection: [],
        exfiltration: [],
        impact: [],
        mitreTechniques: [],
        mitreTactics: [],
        attackChain: [],
      },
      resolution: {
        patches: [],
        mitigations: [],
        workarounds: [],
        bestPractices: [],
        timeline: [],
      },
      context: {
        rootCause: '',
        attackMechanism: '',
        similarIncidents: [],
        businessImpact: '',
        technicalImpact: '',
        userImpact: '',
        eventTimeline: [],
      },
      credibilityScore: 0,
      sources: [],
      validatedAt: new Date().toISOString(),
    }

    // Use 'openai' as preferred to test fallback
    const result = await generateChallenge(userParams, researchData, 'openai')

    expect(result.success).toBe(true)
    expect(result.provider).toBe('anthropic')
  })
})
