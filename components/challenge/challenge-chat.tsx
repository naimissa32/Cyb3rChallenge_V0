"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Send, Loader2 } from "lucide-react"
import type { ChallengeData } from "./challenge-creator"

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
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = async () => {
    if (!input.trim() || isLoading || isGenerating) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    // Simulate AI response and challenge generation
    // TODO: Replace with actual API call
    setTimeout(() => {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "Great! Let me gather information and create your challenge. This will take a moment...",
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, assistantMessage])

      // Simulate generation steps
      const steps = [
        "Recopilando información en OWASP Top Ten",
        "Revisando fuentes de CVE recientes",
        "Diseñando el escenario",
        "Generando preguntas",
        "Revisando contenido",
      ]

      let stepIndex = 0
      const stepInterval = setInterval(() => {
        if (stepIndex < steps.length) {
          onGenerationStart(steps[stepIndex])
          stepIndex++
        } else {
          clearInterval(stepInterval)
          
          // Generate mock challenge
          const mockChallenge: ChallengeData = {
            title: "AWS IAM Privilege Escalation Challenge",
            scenario: "Acme Corp utiliza Okta como SSO para acceso a sus cuentas de AWS. Recientemente se descubrieron accesos irregulares en el entorno de producción de AWS a través de credenciales federadas.",
            questions: [
              {
                id: "1",
                type: "multiple-choice",
                text: "¿Qué tipo de vulnerabilidad en Okta podría permitir a un atacante acceder indebidamente a AWS con credenciales federadas?",
                options: [
                  "Phishing de credenciales mediante página falsa de Okta",
                  "Reutilización de tokens de sesión (session replay) en Okta",
                  "Inyección SQL en la base de datos de usuarios de Okta",
                  "Desbordamiento de búfer en el agente de Okta",
                ],
                correctAnswer: 1,
                explanation: "La reutilización de tokens de sesión es la más relevante; hubo un caso reportado donde tokens JWT de Okta no expirados se reutilizaron para acceder a AWS.",
              },
            ],
            status: "preview",
          }

          onChallengeGenerated(mockChallenge)
          setIsLoading(false)

          const completionMessage: Message = {
            id: (Date.now() + 2).toString(),
            role: "assistant",
            content: "¡Perfecto! He creado tu challenge. Revisa el preview a la derecha y haz los ajustes que necesites.",
            timestamp: new Date(),
          }

          setMessages((prev) => [...prev, completionMessage])
        }
      }, 2000)
    }, 1000)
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
            <div className="bg-muted rounded-lg px-4 py-2">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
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
