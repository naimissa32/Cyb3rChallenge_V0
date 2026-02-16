"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Send, Loader2, AlertCircle } from "lucide-react"
import type { ChallengeData } from "./challenge-creator"
import type { ChallengeGenerationRequest, GenerationSessionStatus, ApiResponse } from "@/types/api"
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
      content: "Hi! I'm here to help you create a cybersecurity challenge. What topic or scenario would you like to focus on?",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)
  const [pollingAttempts, setPollingAttempts] = useState(0)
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
   * Start challenge generation
   */
  const startGeneration = async (topic: string) => {
    try {
      setIsLoading(true)
      setPollingAttempts(0)

      // Prepare request body
      const requestBody: ChallengeGenerationRequest = {
        topic: topic.trim(),
        questionCount: 5, // Default
        includeCommands: true,
        warRoomMode: true,
      }

      // Call API to start generation
      const response = await fetch("/api/challenges/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": "anonymous", // TODO: Get from auth context
        },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        const errorData: ApiResponse<unknown> = await response.json()
        throw new Error(
          errorData.success === false
            ? errorData.error.message
            : "Failed to start challenge generation"
        )
      }

      const data: ApiResponse<{ sessionId: string; message: string }> = await response.json()

      if (!data.success || !data.data.sessionId) {
        throw new Error("Invalid response from server")
      }

      const sessionId = data.data.sessionId
      setCurrentSessionId(sessionId)

      // Add confirmation message
      const confirmationMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: "Great! I'm gathering information and creating your challenge. This will take a moment...",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, confirmationMessage])

      // Start polling for status
      startPolling(sessionId)
    } catch (error) {
      console.error("Error starting generation:", error)
      setIsLoading(false)
      stopPolling()
      
      const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred"
      
      // Provide user-friendly error messages
      let userFriendlyMessage = errorMessage
      if (errorMessage.includes("Failed to fetch") || errorMessage.includes("NetworkError")) {
        userFriendlyMessage = "Network error. Please check your connection and try again."
      } else if (errorMessage.includes("VALIDATION_ERROR")) {
        userFriendlyMessage = "Invalid input. Please provide a valid topic for your challenge."
      }
      
      toast.error("Failed to start generation", {
        description: userFriendlyMessage,
        action: {
          label: "Retry",
          onClick: () => {
            setInput("")
            inputRef.current?.focus()
          },
        },
      })

      const errorMsg: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: `I'm sorry, I encountered an error: ${userFriendlyMessage}. Please try again with a different topic.`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMsg])
    }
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
          throw new Error("Generation timeout. The process is taking longer than expected. Please try again.")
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
          const progressMessage = status.status === 'researching' 
            ? `Researching vulnerabilities... (${status.progress}%)`
            : status.status === 'generating'
            ? `Generating challenge... (${status.progress}%)`
            : `Processing... (${status.progress}%)`
          
          onGenerationStart(progressMessage)
        }

        // Handle different statuses
        switch (status.status) {
          case "completed":
            if (status.challenge) {
              stopPolling()
              setIsLoading(false)
              
              // Transform and show challenge
              const challengeData = transformChallengeToChallengeData(status.challenge)
              onChallengeGenerated(challengeData)

              // Add completion message
              const completionMessage: Message = {
                id: Date.now().toString(),
                role: "assistant",
                content: "Perfect! I've created your challenge. Review the preview on the right and make any adjustments you need.",
                timestamp: new Date(),
              }
              setMessages((prev) => [...prev, completionMessage])
            }
            break

          case "error":
            stopPolling()
            setIsLoading(false)
            const errorMsg = status.error || "An error occurred during generation"
            
            toast.error("Generation failed", {
              description: errorMsg,
              action: {
                label: "Retry",
                onClick: () => {
                  // Allow user to retry by sending a new message
                  setInput("")
                },
              },
            })
            
            throw new Error(errorMsg)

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

        const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred"
        
        // Only show toast if it's not already shown (avoid duplicates)
        if (!errorMessage.includes("timeout")) {
          toast.error("Generation failed", {
            description: errorMessage,
            action: {
              label: "Retry",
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
          content: `I'm sorry, there was an error: ${errorMessage}. Please try again with a different topic or check your connection.`,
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
    setCurrentSessionId(null)
    setPollingAttempts(0)
  }

  /**
   * Handle send message
   */
  const handleSend = async () => {
    if (!input.trim() || isLoading || isGenerating) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    const topic = input.trim()
    setInput("")

    // Start generation
    await startGeneration(topic)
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
              <span className="text-sm text-muted-foreground">Generating challenge...</span>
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
            placeholder="Describe your challenge..."
            disabled={isLoading || isGenerating}
            className="flex-1"
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isLoading || isGenerating}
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
