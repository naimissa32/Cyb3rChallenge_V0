/**
 * Chat Orchestrator Tests
 * 
 * Unit tests for chat orchestrator service
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  createConversationSession,
  createConversationSessionWithParams,
  getConversationState,
  updateConversationStage,
} from '@/lib/services/chat-orchestrator'
import type { CollectedParams } from '@/types/conversation'

// Mock Prisma
vi.mock('@/lib/db/client', () => ({
  prisma: {
    conversationSession: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
      delete: vi.fn(),
    },
  },
}))

describe('Chat Orchestrator', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should create a new conversation session', async () => {
    const { prisma } = await import('@/lib/db/client')

    const mockSession = {
      id: 'session_123',
      userId: null,
      stage: 'greeting',
      collectedParams: '{}',
      history: '[]',
      createdAt: new Date(),
      updatedAt: new Date(),
      expiresAt: new Date(Date.now() + 3600000),
    }

    ;(prisma.conversationSession.upsert as any).mockResolvedValueOnce(mockSession)

    const session = await createConversationSession()

    expect(session).toBeDefined()
    expect(session.sessionId).toContain('session_')
    expect(session.stage).toBe('greeting')
    expect(session.collected).toEqual({})
    expect(session.history).toEqual([])
  })

  it('should create session with initial parameters', async () => {
    const { prisma } = await import('@/lib/db/client')

    const params: CollectedParams = {
      topic: 'AWS IAM',
      focus: 'vulnerabilities',
      audience: 'mid',
      questionCount: 5,
    }

    const mockSession = {
      id: 'session_123',
      userId: null,
      stage: 'confirm',
      collectedParams: JSON.stringify(params),
      history: '[]',
      createdAt: new Date(),
      updatedAt: new Date(),
      expiresAt: new Date(Date.now() + 3600000),
    }

    ;(prisma.conversationSession.upsert as any).mockResolvedValueOnce(mockSession)

    const session = await createConversationSessionWithParams(params)

    expect(session).toBeDefined()
    expect(session.stage).toBe('confirm')
    expect(session.collected.topic).toBe('AWS IAM')
    expect(session.collected.focus).toBe('vulnerabilities')
  })

  it('should get conversation state by session ID', async () => {
    const { prisma } = await import('@/lib/db/client')

    const mockSession = {
      id: 'session_123',
      userId: null,
      stage: 'topic',
      collectedParams: JSON.stringify({ topic: 'AWS IAM' }),
      history: JSON.stringify([]),
      createdAt: new Date(),
      updatedAt: new Date(),
      expiresAt: new Date(Date.now() + 3600000),
    }

    ;(prisma.conversationSession.findUnique as any).mockResolvedValueOnce(mockSession)

    const state = await getConversationState('session_123')

    expect(state).toBeDefined()
    expect(state?.sessionId).toBe('session_123')
    expect(state?.stage).toBe('topic')
    expect(state?.collected.topic).toBe('AWS IAM')
  })

  it('should return null for expired sessions', async () => {
    const { prisma } = await import('@/lib/db/client')

    const expiredSession = {
      id: 'session_123',
      userId: null,
      stage: 'topic',
      collectedParams: '{}',
      history: '[]',
      createdAt: new Date(Date.now() - 7200000),
      updatedAt: new Date(Date.now() - 7200000),
      expiresAt: new Date(Date.now() - 3600000), // Expired 1 hour ago
    }

    ;(prisma.conversationSession.findUnique as any).mockResolvedValueOnce(expiredSession)
    ;(prisma.conversationSession.delete as any).mockResolvedValueOnce(expiredSession)

    const state = await getConversationState('session_123')

    expect(state).toBeNull()
    expect(prisma.conversationSession.delete).toHaveBeenCalled()
  })

  it('should update conversation stage', async () => {
    const { prisma } = await import('@/lib/db/client')

    const existingSession = {
      id: 'session_123',
      userId: null,
      stage: 'topic',
      collectedParams: '{}',
      history: '[]',
      createdAt: new Date(),
      updatedAt: new Date(),
      expiresAt: new Date(Date.now() + 3600000),
    }

    const updatedSession = {
      ...existingSession,
      stage: 'focus',
      collectedParams: JSON.stringify({ topic: 'AWS IAM' }),
    }

    ;(prisma.conversationSession.findUnique as any).mockResolvedValueOnce(existingSession)
    ;(prisma.conversationSession.upsert as any).mockResolvedValueOnce(updatedSession)

    const state = await updateConversationStage('session_123', 'focus', { topic: 'AWS IAM' })

    expect(state).toBeDefined()
    expect(state?.stage).toBe('focus')
    expect(state?.collected.topic).toBe('AWS IAM')
  })
})
