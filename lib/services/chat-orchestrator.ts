/**
 * Chat Orchestrator Service
 * 
 * Manages conversational challenge creation flow, coordinates with research
 * and AI/LLM agents, and handles state persistence.
 */

import { prisma } from '@/lib/db/client'
import { parseJsonField, stringifyJsonField } from '@/lib/db/helpers'
import type {
    ConversationState,
    ConversationStage,
    CollectedParams,
    Message,
    ChatMessage,
    ChatResponse,
    FocusArea,
    AudienceLevel,
} from '@/types/conversation'
import { performResearch } from '@/lib/research/research-agent'
import { generateChallenge } from './ai-llm-specialist'
import type { ResearchQuery } from '@/types/research'
import type { UserParams } from '@/lib/llm/prompt-builder'

// Session timeout: 1 hour
const SESSION_TIMEOUT_MS = 60 * 60 * 1000

/**
 * Create a new conversation session
 */
export async function createConversationSession(
    userId?: string
): Promise<ConversationState> {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(7)}`
    const now = new Date()
    const expiresAt = new Date(now.getTime() + SESSION_TIMEOUT_MS)

    const state: ConversationState = {
        sessionId,
        userId,
        stage: 'greeting',
        collected: {},
        history: [],
        lastUpdate: now,
        expiresAt,
    }

    // Save to database
    await saveConversationState(state)

    return state
}

/**
 * Create a conversation session with initial parameters (for direct API calls)
 * This bypasses the conversational flow and sets all parameters at once
 */
export async function createConversationSessionWithParams(
    params: CollectedParams,
    userId?: string
): Promise<ConversationState> {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(7)}`
    const now = new Date()
    const expiresAt = new Date(now.getTime() + SESSION_TIMEOUT_MS)

    const state: ConversationState = {
        sessionId,
        userId,
        stage: 'confirm', // Start at confirm stage since we have all params
        collected: params,
        history: [],
        lastUpdate: now,
        expiresAt,
    }

    // Save to database
    await saveConversationState(state)

    return state
}

/**
 * Get conversation state by session ID
 */
export async function getConversationState(
    sessionId: string
): Promise<ConversationState | null> {
    try {
        const now = new Date()

        const session = await prisma.conversationSession.findUnique({
            where: { id: sessionId },
        })

        if (!session) {
            return null
        }

        // Check if session expired
        if (now > session.expiresAt) {
            // Delete expired session
            await prisma.conversationSession.delete({
                where: { id: sessionId },
            })
            return null
        }

        // Parse state from database
        const collected = parseJsonField<CollectedParams>(
            session.collectedParams,
            {}
        )
        const history = parseJsonField<Message[]>(session.history, [])

        return {
            sessionId: session.id,
            userId: session.userId || undefined,
            stage: session.stage as ConversationStage,
            collected,
            history,
            lastUpdate: session.updatedAt,
            expiresAt: session.expiresAt,
        }
    } catch (error) {
        console.error('Error getting conversation state:', error)
        return null
    }
}

/**
 * Save conversation state to database
 */
async function saveConversationState(state: ConversationState): Promise<void> {
    try {
        await prisma.conversationSession.upsert({
            where: { id: state.sessionId },
            update: {
                stage: state.stage,
                collectedParams: stringifyJsonField(state.collected),
                history: stringifyJsonField(state.history),
                updatedAt: new Date(),
                expiresAt: state.expiresAt,
            },
            create: {
                id: state.sessionId,
                userId: state.userId || null,
                stage: state.stage,
                collectedParams: stringifyJsonField(state.collected),
                history: stringifyJsonField(state.history),
                expiresAt: state.expiresAt,
            },
        })
    } catch (error) {
        console.error('Error saving conversation state:', error)
        throw error
    }
}

/**
 * Update conversation stage
 */
export async function updateConversationStage(
    sessionId: string,
    stage: ConversationStage,
    collected?: Partial<CollectedParams>
): Promise<ConversationState | null> {
    const state = await getConversationState(sessionId)
    if (!state) {
        return null
    }

    // Check if session expired
    if (new Date() > state.expiresAt) {
        return null
    }

    // Update state
    state.stage = stage
    state.lastUpdate = new Date()

    if (collected) {
        state.collected = { ...state.collected, ...collected }
    }

    // Save updated state
    await saveConversationState(state)

    return state
}

/**
 * Add message to conversation history
 */
export async function addMessageToHistory(
    sessionId: string,
    message: Message
): Promise<void> {
    const state = await getConversationState(sessionId)
    if (!state) {
        return
    }

    state.history.push(message)
    state.lastUpdate = new Date()

    await saveConversationState(state)
}

/**
 * Process user message and return response
 */
export async function processUserMessage(
    sessionId: string,
    userMessage: string
): Promise<ChatResponse> {
    const state = await getConversationState(sessionId)
    if (!state) {
        // Create new session if not found
        const newState = await createConversationSession()
        return await processUserMessage(newState.sessionId, userMessage)
    }

    // Add user message to history
    await addMessageToHistory(sessionId, {
        id: `msg_${Date.now()}`,
        role: 'user',
        content: userMessage,
        timestamp: new Date(),
    })

    // Process based on current stage
    let response: ChatResponse

    switch (state.stage) {
        case 'greeting':
            response = await handleGreetingStage(state, userMessage)
            break
        case 'topic':
            response = await handleTopicStage(state, userMessage)
            break
        case 'focus':
            response = await handleFocusStage(state, userMessage)
            break
        case 'audience':
            response = await handleAudienceStage(state, userMessage)
            break
        case 'format':
            response = await handleFormatStage(state, userMessage)
            break
        case 'warroom':
            response = await handleWarRoomStage(state, userMessage)
            break
        case 'confirm':
            response = await handleConfirmStage(state, userMessage)
            break
        case 'generating':
            response = {
                message: 'Challenge generation in progress. Please wait...',
                stage: 'generating',
                progress: 50,
            }
            break
        default:
            response = {
                message: 'I encountered an error. Let me start over.',
                stage: 'greeting',
            }
    }

    // Add assistant response to history
    if (response.message) {
        await addMessageToHistory(sessionId, {
            id: `msg_${Date.now()}_assistant`,
            role: 'assistant',
            content: response.message,
            timestamp: new Date(),
        })
    }

    return response
}

/**
 * Handle greeting stage
 */
async function handleGreetingStage(
    state: ConversationState,
    userMessage: string
): Promise<ChatResponse> {
    const greeting = `¡Hola! 👋 Voy a ayudarte a crear un challenge personalizado de ciberseguridad.

¿Sobre qué tema te gustaría enfocarte? Puedes mencionar servicios, tecnologías o áreas específicas (ej: "AWS IAM y Okta", "vulnerabilidades web", etc.)`

    await updateConversationStage(state.sessionId, 'topic')

    return {
        message: greeting,
        stage: 'topic',
    }
}

/**
 * Handle topic stage
 */
async function handleTopicStage(
    state: ConversationState,
    userMessage: string
): Promise<ChatResponse> {
    // Extract topic and services from user message
    const topic = userMessage.trim()
    const services = extractServices(userMessage)

    await updateConversationStage(state.sessionId, 'focus', {
        topic,
        services,
    })

    const response = `Excelente elección. ${topic} es un tema muy relevante.

¿Qué aspecto específico te interesa más?

A) Configuración y troubleshooting técnico
B) Vulnerabilidades e incident response
C) Best practices y hardening
D) Déjame sugerirte basado en vulnerabilidades recientes`

    return {
        message: response,
        stage: 'focus',
        collected: { topic, services },
    }
}

/**
 * Handle focus stage
 */
async function handleFocusStage(
    state: ConversationState,
    userMessage: string
): Promise<ChatResponse> {
    const focus = parseFocusChoice(userMessage)

    if (!focus) {
        return {
            message: 'Por favor elige una opción válida (A, B, C o D)',
            stage: 'focus',
        }
    }

    await updateConversationStage(state.sessionId, 'audience', { focus })

    const response = `Perfecto, vamos con ${getFocusLabel(focus)}.

¿Para qué nivel de audiencia es este challenge?

• Junior (< 2 años de experiencia)
• Mid-level (2-5 años)
• Senior (5+ años)
• Mixed team`

    return {
        message: response,
        stage: 'audience',
        collected: { ...state.collected, focus },
    }
}

/**
 * Handle audience stage
 */
async function handleAudienceStage(
    state: ConversationState,
    userMessage: string
): Promise<ChatResponse> {
    const audience = parseAudienceChoice(userMessage)

    if (!audience) {
        return {
            message: 'Por favor elige un nivel válido (Junior, Mid-level, Senior o Mixed)',
            stage: 'audience',
        }
    }

    await updateConversationStage(state.sessionId, 'format', { audience })

    const response = `Genial, apuntaremos a nivel ${getAudienceLabel(audience)}. 🎯

¿Cuántas preguntas quieres que tenga el challenge?

• 5 preguntas (15-20 min) - Gratis ✅
• 10 preguntas (30-40 min) - Premium ⭐
• Personalizado (especifica el número)`

    return {
        message: response,
        stage: 'format',
        collected: { ...state.collected, audience },
    }
}

/**
 * Handle format stage
 */
async function handleFormatStage(
    state: ConversationState,
    userMessage: string
): Promise<ChatResponse> {
    const questionCount = parseQuestionCount(userMessage)

    if (!questionCount || questionCount < 1) {
        return {
            message: 'Por favor especifica un número válido de preguntas (mínimo 1)',
            stage: 'format',
        }
    }

    await updateConversationStage(state.sessionId, 'warroom', {
        questionCount,
    })

    const response = `Perfecto, ${questionCount} preguntas para un challenge de ~${Math.round(questionCount * 3)}-${Math.round(questionCount * 4)} minutos.

¿Quieres incluir preguntas con comandos CLI? (Sí/No)`

    return {
        message: response,
        stage: 'warroom',
        collected: { ...state.collected, questionCount },
    }
}

/**
 * Handle War Room stage
 */
async function handleWarRoomStage(
    state: ConversationState,
    userMessage: string
): Promise<ChatResponse> {
    const includeCommands = parseYesNo(userMessage)
    const warRoomMode = includeCommands // For now, War Room mode = CLI commands

    await updateConversationStage(state.sessionId, 'confirm', {
        includeCommands,
        warRoomMode,
    })

    const summary = buildConfirmationSummary(state.collected, {
        includeCommands,
        warRoomMode,
    })

    const response = `Perfecto. Aquí está el resumen de tu challenge:

${summary}

¿Todo se ve bien? Responde "Sí" para generar el challenge o "No" para editar algo.`

    return {
        message: response,
        stage: 'confirm',
        collected: { ...state.collected, includeCommands, warRoomMode },
    }
}

/**
 * Handle confirm stage
 */
async function handleConfirmStage(
    state: ConversationState,
    userMessage: string
): Promise<ChatResponse> {
    const confirmed = parseYesNo(userMessage)

    if (!confirmed) {
        return {
            message: '¿Qué te gustaría cambiar? Puedes decirme qué ajustar.',
            stage: 'confirm',
        }
    }

    // Start generation process
    await updateConversationStage(state.sessionId, 'generating')

    return {
        message: '¡Perfecto! Comenzando la generación de tu challenge...',
        stage: 'generating',
        progress: 0,
    }
}

/**
 * Start challenge generation process
 */
export async function startChallengeGeneration(
    sessionId: string,
    onProgress?: (progress: number, message: string) => void
): Promise<{ success: boolean; challengeId?: string; error?: string }> {
    const state = await getConversationState(sessionId)
    if (!state || state.stage !== 'generating') {
        return { success: false, error: 'Invalid session state' }
    }

    try {
        // Step 1: Research (20%)
        onProgress?.(20, 'Investigando vulnerabilidades recientes...')
        const researchQuery: ResearchQuery = {
            topic: state.collected.topic || '',
            keywords: extractKeywords(state.collected),
            services: state.collected.services || [],
            timeRange: '6months',
            maxResults: 20,
        }

        const researchResult = await performResearch(researchQuery)

        if (!researchResult.validated) {
            return { success: false, error: 'Research failed' }
        }

        // Step 2: Generate challenge (60%)
        onProgress?.(60, 'Generando challenge con IA...')
        const userParams: UserParams = {
            topic: state.collected.topic || '',
            focus: state.collected.focus,
            audience: state.collected.audience,
            questionCount: state.collected.questionCount || 5,
            includeCommands: state.collected.includeCommands,
            warRoomMode: state.collected.warRoomMode,
        }

        const generationResult = await generateChallenge(
            userParams,
            researchResult.validated,
            'auto'
        )

        if (!generationResult.success || !generationResult.challenge) {
            return { success: false, error: generationResult.error || 'Generation failed' }
        }

        // Step 3: Save challenge to database (90%)
        onProgress?.(90, 'Guardando challenge...')

        if (!generationResult.challenge) {
            return { success: false, error: 'Challenge data is missing' }
        }

        // Save challenge to database
        const savedChallenge = await prisma.challenge.create({
            data: {
                title: generationResult.challenge.title,
                scenario: generationResult.challenge.scenario,
                creatorId: state.userId || null,
                status: 'draft',
                researchSources: generationResult.researchSources
                    ? JSON.stringify(generationResult.researchSources)
                    : null,
                questions: {
                    create: generationResult.challenge.questions.map((q, index) => ({
                        type: q.type,
                        text: q.text,
                        correctAnswer: typeof q.correctAnswer === 'number'
                            ? q.correctAnswer.toString()
                            : q.correctAnswer,
                        explanation: q.explanation,
                        sources: JSON.stringify(q.sources || []),
                        order: q.order ?? index,
                        options: q.type === 'multiple-choice' && q.options
                            ? {
                                create: q.options.map((opt, optIndex) => ({
                                    text: opt.text,
                                    order: opt.order ?? optIndex,
                                })),
                            }
                            : undefined,
                    })),
                },
            },
        })

        // Store challengeId in conversation state metadata
        const updatedCollected = {
            ...state.collected,
            challengeId: savedChallenge.id,
        }
        await updateConversationStage(sessionId, 'completed', updatedCollected)

        // Step 4: Complete (100%)
        onProgress?.(100, 'Challenge generado exitosamente!')

        return {
            success: true,
            challengeId: savedChallenge.id,
        }
    } catch (error) {
        console.error('Error generating challenge:', error)
        await updateConversationStage(sessionId, 'error')
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
        }
    }
}

// Helper functions

function extractServices(text: string): string[] {
    const services = ['AWS', 'Azure', 'GCP', 'Okta', 'Auth0', 'Kubernetes', 'Docker', 'Terraform']
    const found: string[] = []

    for (const service of services) {
        if (text.toLowerCase().includes(service.toLowerCase())) {
            found.push(service)
        }
    }

    return found
}

function extractKeywords(collected: CollectedParams): string[] {
    const keywords: string[] = []

    if (collected.topic) {
        keywords.push(collected.topic)
    }

    if (collected.services) {
        keywords.push(...collected.services)
    }

    return keywords
}

function parseFocusChoice(text: string): FocusArea | null {
    const lower = text.toLowerCase().trim()
    if (lower.includes('a') || lower.includes('técnico') || lower.includes('technical')) {
        return 'technical'
    }
    if (lower.includes('b') || lower.includes('vulnerabilidad') || lower.includes('incident')) {
        return 'vulnerabilities'
    }
    if (lower.includes('c') || lower.includes('best practice') || lower.includes('hardening')) {
        return 'best-practices'
    }
    if (lower.includes('d') || lower.includes('sugerir') || lower.includes('suggest')) {
        return 'mixed'
    }
    return null
}

function parseAudienceChoice(text: string): AudienceLevel | null {
    const lower = text.toLowerCase().trim()
    if (lower.includes('junior')) return 'junior'
    if (lower.includes('mid')) return 'mid'
    if (lower.includes('senior')) return 'senior'
    if (lower.includes('mixed') || lower.includes('team')) return 'mixed'
    return null
}

function parseQuestionCount(text: string): number | null {
    const match = text.match(/\d+/)
    if (match) {
        const count = parseInt(match[0], 10)
        if (count >= 1 && count <= 20) {
            return count
        }
    }
    // Default to 5 if "5" or "default" mentioned
    if (text.toLowerCase().includes('5') || text.toLowerCase().includes('default')) {
        return 5
    }
    return null
}

function parseYesNo(text: string): boolean {
    const lower = text.toLowerCase().trim()
    return lower.startsWith('sí') || lower.startsWith('si') || lower.startsWith('yes') || lower.startsWith('y')
}

function getFocusLabel(focus: FocusArea): string {
    const labels: Record<FocusArea, string> = {
        technical: 'Configuración y troubleshooting técnico',
        vulnerabilities: 'Vulnerabilidades e incident response',
        'best-practices': 'Best practices y hardening',
        mixed: 'Enfoque mixto basado en vulnerabilidades recientes',
    }
    return labels[focus]
}

function getAudienceLabel(audience: AudienceLevel): string {
    const labels: Record<AudienceLevel, string> = {
        junior: 'Junior (< 2 años)',
        mid: 'Mid-level (2-5 años)',
        senior: 'Senior (5+ años)',
        mixed: 'Mixed team',
    }
    return labels[audience]
}

function buildConfirmationSummary(
    collected: CollectedParams,
    additional: { includeCommands?: boolean; warRoomMode?: boolean }
): string {
    const parts: string[] = []

    if (collected.topic) {
        parts.push(`📌 Tema: ${collected.topic}`)
    }

    if (collected.focus) {
        parts.push(`🎯 Enfoque: ${getFocusLabel(collected.focus)}`)
    }

    if (collected.audience) {
        parts.push(`👥 Audiencia: ${getAudienceLabel(collected.audience)}`)
    }

    if (collected.questionCount) {
        parts.push(`❓ Preguntas: ${collected.questionCount}`)
    }

    if (additional.includeCommands) {
        parts.push(`💻 Incluir comandos CLI: Sí`)
    }

    if (additional.warRoomMode) {
        parts.push(`🚨 War Room Mode: Activado`)
    }

    return parts.join('\n')
}
