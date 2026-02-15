/**
 * Prompt Builder Tests
 * 
 * Unit tests for prompt building logic
 */

import { describe, it, expect } from 'vitest'
import { buildChallengePrompt } from '@/lib/llm/prompt-builder'
import type { ValidatedInformation } from '@/types/research'

describe('Prompt Builder', () => {
  const mockResearchData: ValidatedInformation = {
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
        references: ['https://example.com/cve'],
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
      businessImpact: 'Test impact',
      technicalImpact: '',
      userImpact: '',
      eventTimeline: [],
    },
    credibilityScore: 80,
    sources: ['https://example.com/cve'],
    validatedAt: new Date().toISOString(),
  }

  it('should build prompt with all sections', () => {
    const userParams = {
      topic: 'AWS IAM',
      focus: 'vulnerabilities',
      audience: 'mid',
      questionCount: 5,
      includeCommands: true,
      warRoomMode: true,
    }

    const prompt = buildChallengePrompt(userParams, mockResearchData)

    expect(prompt).toContain('AWS IAM')
    expect(prompt).toContain('vulnerabilities')
    expect(prompt).toContain('mid')
    expect(prompt).toContain('5')
    expect(prompt).toContain('CVE-2024-1234')
    expect(prompt).toContain('JSON')
  })

  it('should include research context in prompt', () => {
    const userParams = {
      topic: 'Test Topic',
    }

    const prompt = buildChallengePrompt(userParams, mockResearchData)

    expect(prompt).toContain('CVE-2024-1234')
    expect(prompt).toContain('Test vulnerability')
    expect(prompt).toContain('HIGH')
  })

  it('should handle missing optional parameters', () => {
    const userParams = {
      topic: 'Test Topic',
    }

    const prompt = buildChallengePrompt(userParams, mockResearchData)

    expect(prompt).toBeTruthy()
    expect(prompt.length).toBeGreaterThan(0)
  })

  it('should include war room mode instructions when enabled', () => {
    const userParams = {
      topic: 'Test Topic',
      warRoomMode: true,
      includeCommands: true,
    }

    const prompt = buildChallengePrompt(userParams, mockResearchData)

    expect(prompt.toLowerCase()).toContain('war room')
    expect(prompt.toLowerCase()).toContain('command')
  })

  it('should format prompt correctly for JSON output', () => {
    const userParams = {
      topic: 'Test Topic',
    }

    const prompt = buildChallengePrompt(userParams, mockResearchData)

    expect(prompt).toContain('JSON')
    expect(prompt).toContain('title')
    expect(prompt).toContain('scenario')
    expect(prompt).toContain('questions')
  })
})
