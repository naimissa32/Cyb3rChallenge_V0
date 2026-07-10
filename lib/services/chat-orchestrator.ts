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
import { logger, LogCategory, measureTime } from '@/lib/utils/logger'
import { withTimeout, TIMEOUTS } from '@/lib/utils/timeout'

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
            progress: (session as any).progress ?? undefined,
            progressMessage: (session as any).progressMessage ?? undefined,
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
                progress: state.progress ?? null,
                progressMessage: state.progressMessage ?? null,
                updatedAt: new Date(),
                expiresAt: state.expiresAt,
            },
            create: {
                id: state.sessionId,
                userId: state.userId || null,
                stage: state.stage,
                collectedParams: stringifyJsonField(state.collected),
                history: stringifyJsonField(state.history),
                progress: state.progress ?? null,
                progressMessage: state.progressMessage ?? null,
                expiresAt: state.expiresAt,
            },
        })
    } catch (error) {
        console.error('Error saving conversation state:', error)
        throw error
    }
}

/**
 * Update conversation progress
 */
export async function updateConversationProgress(
    sessionId: string,
    progress: number,
    message: string
): Promise<void> {
    const state = await getConversationState(sessionId)
    if (!state) {
        throw new Error(`Session ${sessionId} not found`)
    }

    state.progress = progress
    state.progressMessage = message
    state.lastUpdate = new Date()

    await saveConversationState(state)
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
    userMessage: string,
    userId?: string
): Promise<ChatResponse> {
    logger.info(LogCategory.CONVERSATION, 'process_message', 'Processing user message', {
        sessionId,
        data: { messageLength: userMessage.length },
    })

    const state = await getConversationState(sessionId)
    if (!state) {
        logger.warn(LogCategory.CONVERSATION, 'process_message', 'Session not found, creating new', {
            sessionId,
        })
        // Create new session if not found
        const newState = await createConversationSession(userId)
        return await processUserMessage(newState.sessionId, userMessage, userId)
    }

    logger.debug(LogCategory.CONVERSATION, 'process_message', 'Current conversation state', {
        sessionId,
        data: { stage: state.stage, collected: state.collected },
    })

    // Add user message to history
    await addMessageToHistory(sessionId, {
        id: `msg_${Date.now()}`,
        role: 'user',
        content: userMessage,
        timestamp: new Date(),
    })

    // Process based on current stage

    let chatResponse: ChatResponse
    const startTime = Date.now()

    try {
        switch (state.stage) {
            case 'greeting':
                logger.debug(LogCategory.CONVERSATION, 'handle_stage', 'Handling greeting stage', {
                    sessionId,
                })
                chatResponse = await handleGreetingStage(state, userMessage)
                break
            case 'topic':
                logger.debug(LogCategory.CONVERSATION, 'handle_stage', 'Handling topic stage', {
                    sessionId,
                })
                chatResponse = await handleTopicStage(state, userMessage)
                break
            case 'focus':
                logger.debug(LogCategory.CONVERSATION, 'handle_stage', 'Handling focus stage', {
                    sessionId,
                })
                chatResponse = await handleFocusStage(state, userMessage)
                break
            case 'audience':
                logger.debug(LogCategory.CONVERSATION, 'handle_stage', 'Handling audience stage', {
                    sessionId,
                })
                chatResponse = await handleAudienceStage(state, userMessage)
                break
            case 'format':
                logger.debug(LogCategory.CONVERSATION, 'handle_stage', 'Handling format stage', {
                    sessionId,
                })
                chatResponse = await handleFormatStage(state, userMessage)
                break
            case 'warroom':
                logger.debug(LogCategory.CONVERSATION, 'handle_stage', 'Handling warroom stage', {
                    sessionId,
                })
                chatResponse = await handleWarRoomStage(state, userMessage)
                break
            case 'confirm':
                logger.info(LogCategory.CONVERSATION, 'handle_stage', 'Handling confirm stage', {
                    sessionId,
                })
                chatResponse = await handleConfirmStage(state, userMessage)
                break
            case 'generating':
                chatResponse = {
                    message: 'Challenge generation in progress. Please wait...',
                    stage: 'generating',
                    progress: 50,
                }
                break
            case 'completed':
                logger.debug(LogCategory.CONVERSATION, 'handle_stage', 'Handling completed stage', {
                    sessionId,
                })
                chatResponse = await handleCompletedStage(state, userMessage)
                break
            default:
                logger.warn(LogCategory.CONVERSATION, 'handle_stage', 'Unknown stage, resetting', {
                    sessionId,
                    data: { stage: state.stage },
                })
                chatResponse = {
                    message: 'I encountered an error. Let me start over.',
                    stage: 'greeting',
                }
        }

        const duration = Date.now() - startTime
        logger.info(LogCategory.CONVERSATION, 'process_message', 'Message processed successfully', {
            sessionId,
            duration,
            data: { newStage: chatResponse.stage },
        })
    } catch (error) {
        const duration = Date.now() - startTime
        logger.error(LogCategory.CONVERSATION, 'process_message', 'Error processing message', {
            sessionId,
            duration,
            error: error instanceof Error ? error : new Error(String(error)),
        })
        throw error
    }

    // Add assistant response to history
    if (chatResponse.message) {
        await addMessageToHistory(sessionId, {
            id: `msg_${Date.now()}_assistant`,
            role: 'assistant',
            content: chatResponse.message,
            timestamp: new Date(),
        })
    }

    return chatResponse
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
 * Handle completed stage - user can create another challenge or view the generated one
 */
async function handleCompletedStage(
    state: ConversationState,
    userMessage: string
): Promise<ChatResponse> {
    const lower = userMessage.toLowerCase().trim()

    // Check if user wants to create another challenge
    if (
        lower.includes('otro') ||
        lower.includes('nuevo') ||
        lower.includes('otra vez') ||
        lower.includes('another') ||
        lower.includes('new') ||
        lower.includes('again')
    ) {
        // Reset conversation for new challenge
        logger.info(LogCategory.CONVERSATION, 'handle_completed', 'User wants to create another challenge', {
            sessionId: state.sessionId,
        })

        await updateConversationStage(state.sessionId, 'greeting', {
            topic: undefined,
            services: [],
            focus: undefined,
            audience: undefined,
            questionCount: undefined,
            includeCommands: undefined,
            warRoomMode: undefined,
        })

        return {
            message: '¡Perfecto! Vamos a crear otro challenge. ¿Sobre qué tema te gustaría crear el challenge?',
            stage: 'greeting',
            collected: {},
        }
    }

    // Check if user wants to view the challenge
    if (
        lower.includes('ver') ||
        lower.includes('mostrar') ||
        lower.includes('challenge') ||
        lower.includes('view') ||
        lower.includes('show')
    ) {
        return {
            message: 'Challenge generado exitosamente! 🎉\n\nPuedes ver tus challenges en la página de Challenges. ¿Quieres crear otro challenge?',
            stage: 'completed',
            collected: state.collected,
        }
    }

    // Default: offer options
    return {
        message: `¡Challenge generado exitosamente! 🎉\n\n¿Qué te gustaría hacer ahora?\n\n• Crear otro challenge\n• Ver el challenge generado\n• Editar el challenge\n\nSolo dime qué prefieres.`,
        stage: 'completed',
        collected: state.collected,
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

    // Start generation asynchronously (don't wait)
    startChallengeGeneration(state.sessionId, (progress, message) => {
        console.log(`[Generation ${state.sessionId}] ${progress}%: ${message}`)
    }).catch((error) => {
        console.error(`[Generation ${state.sessionId}] Error:`, error)
    })

    return {
        message: '¡Perfecto! Comenzando la generación de tu challenge... Esto puede tomar unos momentos.',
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
    const generationStartTime = Date.now()

    const currentState = await getConversationState(sessionId)
    logger.info(LogCategory.GENERATION, 'start_generation', 'Starting challenge generation', {
        sessionId,
        data: {
            collected: {
                topic: currentState?.collected.topic,
                questionCount: currentState?.collected.questionCount,
            },
        },
    })

    const state = await getConversationState(sessionId)
    if (!state || state.stage !== 'generating') {
        logger.error(LogCategory.GENERATION, 'start_generation', 'Invalid session state', {
            sessionId,
            data: { stage: state?.stage },
        })
        return { success: false, error: 'Invalid session state' }
    }

    try {
        // Step 1: Research (20%)
        const researchMessage = 'Researching recent vulnerabilities...'
        logger.info(LogCategory.GENERATION, 'research_step', 'Starting research phase', {
            sessionId,
            data: { progress: 20 },
        })

        onProgress?.(20, researchMessage)
        await updateConversationProgress(sessionId, 20, researchMessage)

        const researchQuery: ResearchQuery = {
            topic: state.collected.topic || '',
            keywords: extractKeywords(state.collected),
            services: state.collected.services || [],
            timeRange: '6months',
            maxResults: 20,
        }

        logger.debug(LogCategory.GENERATION, 'research_step', 'Research query prepared', {
            sessionId,
            data: { query: researchQuery },
        })

        const researchStartTime = Date.now()
        const researchResult = await measureTime(
            LogCategory.RESEARCH,
            'perform_research',
            () => withTimeout(
                performResearch(researchQuery),
                TIMEOUTS.RESEARCH,
                'Research operation timed out'
            ),
            { sessionId, data: { query: researchQuery } }
        )
        const researchDuration = Date.now() - researchStartTime

        logger.info(LogCategory.GENERATION, 'research_step', 'Research completed', {
            sessionId,
            duration: researchDuration,
            data: {
                hasValidated: !!researchResult.validated,
                vulnerabilitiesCount: researchResult.validated?.vulnerabilities?.length || 0,
            },
        })

        if (!researchResult.validated) {
            logger.error(LogCategory.GENERATION, 'research_step', 'Research validation failed', {
                sessionId,
                data: {
                    researchResult: {
                        hasResults: !!researchResult.results,
                        resultsCount: researchResult.results?.length || 0,
                    },
                },
            })
            // Update state to error
            await updateConversationStage(sessionId, 'error')
            return { success: false, error: 'Research failed' }
        }

        // Step 2: Generate challenge (60%)
        const generationMessage = 'Generating challenge with AI...'
        logger.info(LogCategory.GENERATION, 'llm_generation_step', 'Starting LLM generation phase', {
            sessionId,
            data: { progress: 60 },
        })

        onProgress?.(60, generationMessage)
        await updateConversationProgress(sessionId, 60, generationMessage)

        const userParams: UserParams = {
            topic: state.collected.topic || '',
            focus: state.collected.focus,
            audience: state.collected.audience,
            questionCount: state.collected.questionCount || 5,
            includeCommands: state.collected.includeCommands,
            warRoomMode: state.collected.warRoomMode,
        }

        logger.debug(LogCategory.GENERATION, 'llm_generation_step', 'User params prepared', {
            sessionId,
            data: { params: userParams },
        })

        const llmStartTime = Date.now()
        const generationResult = await measureTime(
            LogCategory.LLM,
            'generate_challenge',
            () => withTimeout(
                generateChallenge(userParams, researchResult.validated!, 'auto'),
                TIMEOUTS.LLM_GENERATION,
                'LLM generation timed out'
            ),
            { sessionId, data: { userParams } }
        )
        const llmDuration = Date.now() - llmStartTime

        logger.info(LogCategory.GENERATION, 'llm_generation_step', 'LLM generation completed', {
            sessionId,
            duration: llmDuration,
            data: {
                success: generationResult.success,
                provider: generationResult.provider,
                hasChallenge: !!generationResult.challenge,
            },
        })

        if (!generationResult.success || !generationResult.challenge) {
            // Update state to error with descriptive message
            const errorMessage = generationResult.error || 'Generation failed'
            logger.error(LogCategory.GENERATION, 'llm_generation_step', 'LLM generation failed', {
                sessionId,
                error: new Error(errorMessage),
                data: { provider: generationResult.provider },
            })
            await updateConversationProgress(sessionId, 60, `Error: ${errorMessage}`)
            await updateConversationStage(sessionId, 'error')
            return { success: false, error: errorMessage }
        }

        // Step 3: Save challenge to database (90%)
        const saveMessage = 'Saving challenge...'
        logger.info(LogCategory.GENERATION, 'save_step', 'Starting database save phase', {
            sessionId,
            data: {
                progress: 90,
                challengeTitle: generationResult.challenge.title,
                questionsCount: generationResult.challenge.questions.length,
            },
        })

        onProgress?.(90, saveMessage)
        await updateConversationProgress(sessionId, 90, saveMessage)

        if (!generationResult.challenge) {
            return { success: false, error: 'Challenge data is missing' }
        }

        // Store challenge data in a const to avoid TypeScript errors
        const challengeData = generationResult.challenge

        // Save challenge to database (optimized with transaction and batch inserts)
        const saveStartTime = Date.now()
        const savedChallenge = await prisma.$transaction(async (tx) => {
            try {
                // Step 1: Create challenge
                const challenge = await tx.challenge.create({
                    data: {
                        title: challengeData.title,
                        scenario: challengeData.scenario,
                        creatorId: state.userId || null,
                        status: 'draft',
                        researchSources: generationResult.researchSources
                            ? JSON.stringify(generationResult.researchSources)
                            : null,
                        metadata: state.collected.newsContext
                            ? JSON.stringify({ inspiredBy: state.collected.newsContext })
                            : null,
                    },
                })

                // Step 2: Prepare questions data for batch insert
                const questionsData = challengeData.questions.map((q, index) => ({
                    challengeId: challenge.id,
                    type: q.type,
                    text: q.text,
                    correctAnswer: typeof q.correctAnswer === 'number'
                        ? q.correctAnswer.toString()
                        : q.correctAnswer,
                    explanation: q.explanation,
                    sources: JSON.stringify(q.sources || []),
                    order: q.order ?? index,
                }))

                // Validate questions data
                if (questionsData.length === 0) {
                    throw new Error('Cannot save challenge without questions')
                }

                // Step 3: Batch insert all questions
                await tx.question.createMany({
                    data: questionsData,
                })

                // Step 4: Fetch created questions to get their IDs (needed for options)
                const createdQuestions = await tx.question.findMany({
                    where: { challengeId: challenge.id },
                    orderBy: { order: 'asc' },
                })

                // Step 5: Prepare and batch insert all options
                const optionsData: Array<{ questionId: string; text: string; order: number }> = []
                for (let i = 0; i < challengeData.questions.length; i++) {
                    const q = challengeData.questions[i]
                    const questionId = createdQuestions[i]?.id

                    if (q.type === 'multiple-choice' && q.options && questionId) {
                        for (let optIndex = 0; optIndex < q.options.length; optIndex++) {
                            const opt = q.options[optIndex]
                            optionsData.push({
                                questionId,
                                text: opt.text,
                                order: opt.order ?? optIndex,
                            })
                        }
                    }
                }

                // Batch insert all options at once
                if (optionsData.length > 0) {
                    await tx.option.createMany({
                        data: optionsData,
                    })
                }

                // Step 6: Return challenge with all relations
                return tx.challenge.findUnique({
                    where: { id: challenge.id },
                    include: {
                        questions: {
                            include: {
                                options: true,
                            },
                            orderBy: { order: 'asc' },
                        },
                    },
                })
            } catch (error) {
                logger.error(LogCategory.GENERATION, 'save_transaction', 'Transaction failed during challenge save', {
                    sessionId,
                    error: error instanceof Error ? error : new Error(String(error)),
                })
                throw error // Re-throw para que Prisma haga rollback automático
            }
        })

        if (!savedChallenge) {
            throw new Error('Failed to save challenge to database')
        }

        const saveDuration = Date.now() - saveStartTime
        logger.info(LogCategory.GENERATION, 'save_step', 'Challenge saved to database (optimized)', {
            sessionId,
            duration: saveDuration,
            data: {
                challengeId: savedChallenge.id,
                questionsCount: challengeData.questions.length,
                optionsCount: challengeData.questions.reduce(
                    (sum, q) => sum + (q.options?.length || 0),
                    0
                ),
            },
        })

        // Store challengeId in conversation state metadata
        const updatedCollected = {
            ...state.collected,
            challengeId: savedChallenge.id,
        }
        await updateConversationStage(sessionId, 'completed', updatedCollected)

        // Step 4: Complete (100%)
        const completeMessage = 'Challenge generated successfully — complete!'
        const totalDuration = Date.now() - generationStartTime

        logger.info(LogCategory.GENERATION, 'save_step', 'Challenge saved successfully', {
            sessionId,
            duration: Date.now() - generationStartTime,
            data: { challengeId: savedChallenge.id },
        })

        onProgress?.(100, completeMessage)
        await updateConversationProgress(sessionId, 100, completeMessage)

        logger.info(LogCategory.GENERATION, 'start_generation', 'Challenge generation completed successfully', {
            sessionId,
            duration: totalDuration,
            data: { challengeId: savedChallenge.id },
        })

        return {
            success: true,
            challengeId: savedChallenge.id,
        }
    } catch (error) {
        const totalDuration = Date.now() - generationStartTime
        logger.error(LogCategory.GENERATION, 'start_generation', 'Challenge generation failed', {
            sessionId,
            duration: totalDuration,
            error: error instanceof Error ? error : new Error(String(error)),
        })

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
    const normalized = text.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    return normalized.startsWith('si') || normalized.startsWith('yes') || normalized.startsWith('y')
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
