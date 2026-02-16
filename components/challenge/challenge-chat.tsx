"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Send, Loader2 } from "lucide-react"
import type { ChallengeData } from "./challenge-creator"
import type { GenerationSessionStatus, ApiResponse } from "@/types/api"
import type { Challenge } from "@/types/challenge"
import { toast } from "sonner"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

interface ChallengeChatProps {
  onChallengeGenerated: (challenge: ChallengeData) => void
  onGenerationStart: (step: string) => void
  isGenerating: boolean
}

// Polling interval: 2.5 seconds
const POLLING_INTERVAL_MS = 2500

// Maximum polling attempts before timeout
const MAX_POLLING_ATTEMPTS = 120 // 5 minutes max (120 * 2.5s)

export function ChallengeChat({
  onChallengeGenerated,
  onGenerationStart,
  isGenerating,
}: ChallengeChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: "¡Hola! 👋 Voy a ayudarte a crear un challenge personalizado de ciberseguridad. ¿Sobre qué tema te gustaría enfocarte?",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)
  const [pollingAttempts, setPollingAttempts] = useState(0)
  const [isInGeneration, setIsInGeneration] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current)
      }
    }
  }, [])

  /**
   * Transform Challenge from API to ChallengeData for component
   */
  const transformChallengeToChallengeData = (challenge: Challenge): ChallengeData => {
    return {
      id: challenge.id,
      title: challenge.title,
      scenario: challenge.scenario,
      questions: challenge.questions.map((q) => ({
        id: q.id,
        type: q.type,
        text: q.text,
        options: q.options?.map((opt) => opt.text) || [],
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        validationCriteria: q.type === 'open-ended' ? 'Command or text input' : undefined,
      })),
      status: "preview",
    }
  }

  /**
   * Send message to conversation API
   */
  const sendMessage = async (userMessage: string) => {
    try {
      setIsLoading(true)

      const response = await fetch("/api/conversation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": "anonymous", // TODO: Get from auth context
        },
        body: JSON.stringify({
          message: userMessage,
          sessionId: currentSessionId,
        }),
      })

      if (!response.ok) {
        const errorData: ApiResponse<unknown> = await response.json()
        throw new Error(
          errorData.success === false
            ? errorData.error.message
            : "Failed to send message"
        )
      }

      const data: ApiResponse<{
        sessionId: string
        response: string
        stage: string
        progress?: number
        shouldStartGeneration?: boolean
      }> = await response.json()

      if (!data.success || !data.data) {
        throw new Error("Invalid response from server")
      }

      const { sessionId, response: assistantResponse, stage, shouldStartGeneration } = data.data

      // Store session ID
      if (sessionId && !currentSessionId) {
        setCurrentSessionId(sessionId)
      }

      // Add assistant response
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: assistantResponse,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, assistantMessage])

      // If we should start generation, trigger it
      if (shouldStartGeneration && sessionId) {
        setIsInGeneration(true)
        startGenerationProcess(sessionId)
      }

      setIsLoading(false)
    } catch (error) {
      console.error("Error sending message:", error)
      setIsLoading(false)

      const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred"
      
      // Provide user-friendly error messages
      let userFriendlyMessage = errorMessage
      if (errorMessage.includes("Failed to fetch") || errorMessage.includes("NetworkError")) {
        userFriendlyMessage = "Error de conexión. Por favor verifica tu conexión e intenta de nuevo."
      }
      
      toast.error("Error al enviar mensaje", {
        description: userFriendlyMessage,
      })

      const errorMsg: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: `Lo siento, encontré un error: ${userFriendlyMessage}. Por favor intenta de nuevo.`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMsg])
    }
  }

  /**
   * Start challenge generation process
   * Generation is automatically started by handleConfirmStage in chat-orchestrator
   * We just need to start polling for status
   */
  const startGenerationProcess = async (sessionId: string) => {
    // Start polling for status
    startPolling(sessionId)
  }

  /**
   * Poll for generation status
   */
  const startPolling = (sessionId: string) => {
    // Clear any existing polling
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
    }

    let attempts = 0

    const poll = async () => {
      try {
        attempts++
        setPollingAttempts(attempts)

        // Check for timeout
        if (attempts >= MAX_POLLING_ATTEMPTS) {
          stopPolling()
          throw new Error("El proceso está tomando más tiempo del esperado. Por favor intenta de nuevo.")
        }

        const response = await fetch(`/api/challenges/generate/${sessionId}`, {
          method: "GET",
          headers: {
            "x-user-id": "anonymous", // TODO: Get from auth context
          },
        })

        if (!response.ok) {
          const errorData: ApiResponse<unknown> = await response.json()
          throw new Error(
            errorData.success === false
              ? errorData.error.message
              : "Failed to get generation status"
          )
        }

        const data: ApiResponse<GenerationSessionStatus> = await response.json()

        if (!data.success || !data.data) {
          throw new Error("Invalid response from server")
        }

        const status = data.data

        // Update progress message
        if (status.progress > 0) {
          // Use message from backend if available, otherwise generate one
          const progressMessage = status.message 
            ? `${status.message} (${status.progress}%)`
            : status.status === 'researching' 
            ? `Investigando vulnerabilidades... (${status.progress}%)`
            : status.status === 'generating'
            ? `Generando challenge... (${status.progress}%)`
            : `Procesando... (${status.progress}%)`
          
          onGenerationStart(progressMessage)
        }

        // Handle different statuses
        switch (status.status) {
          case "completed":
            if (status.challenge) {
              stopPolling()
              setIsLoading(false)
              setIsInGeneration(false)
              
              // Transform and show challenge
              const challengeData = transformChallengeToChallengeData(status.challenge)
              onChallengeGenerated(challengeData)

              // Add completion message
              const completionMessage: Message = {
                id: Date.now().toString(),
                role: "assistant",
                content: "¡Perfecto! He creado tu challenge. Revisa el preview a la derecha y haz los ajustes que necesites.",
                timestamp: new Date(),
              }
              setMessages((prev) => [...prev, completionMessage])
            }
            break

          case "error":
            stopPolling()
            setIsLoading(false)
            setIsInGeneration(false)
            const errorMsg = status.error || "Ocurrió un error durante la generación"
            
            toast.error("Error en la generación", {
              description: errorMsg,
              action: {
                label: "Reintentar",
                onClick: () => {
                  setInput("")
                },
              },
            })
            
            const errorMessage: Message = {
              id: Date.now().toString(),
              role: "assistant",
              content: `Lo siento, hubo un error: ${errorMsg}. Por favor intenta crear otro challenge.`,
              timestamp: new Date(),
            }
            setMessages((prev) => [...prev, errorMessage])
            break

          case "pending":
          case "researching":
          case "generating":
            // Continue polling
            break

          default:
            // Unknown status, continue polling
            break
        }
      } catch (error) {
        console.error("Error polling status:", error)
        stopPolling()
        setIsLoading(false)
        setIsInGeneration(false)

        const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred"
        
        // Only show toast if it's not already shown (avoid duplicates)
        if (!errorMessage.includes("timeout")) {
          toast.error("Error al verificar estado", {
            description: errorMessage,
            action: {
              label: "Reintentar",
              onClick: () => {
                setInput("")
                inputRef.current?.focus()
              },
            },
          })
        }

        const errorMsg: Message = {
          id: Date.now().toString(),
          role: "assistant",
          content: `Lo siento, hubo un error: ${errorMessage}. Por favor intenta de nuevo.`,
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, errorMsg])
      }
    }

    // Start polling immediately, then every interval
    poll()
    pollingIntervalRef.current = setInterval(poll, POLLING_INTERVAL_MS)
  }

  /**
   * Stop polling
   */
  const stopPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
      pollingIntervalRef.current = null
    }
    setPollingAttempts(0)
  }

  /**
   * Handle send message
   */
  const handleSend = async () => {
    if (!input.trim() || isLoading || isGenerating || isInGeneration) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    const messageText = input.trim()
    setInput("")

    // Send message to conversation API
    await sendMessage(messageText)
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-2 ${
                message.role === "user"
                  ? "bg-accent text-accent-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <p className="text-sm whitespace-pre-wrap">{message.content}</p>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-lg px-4 py-2 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Pensando...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-border p-4">
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Escribe tu respuesta..."
            disabled={isLoading || isGenerating || isInGeneration}
            className="flex-1"
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isLoading || isGenerating || isInGeneration}
            size="icon"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
