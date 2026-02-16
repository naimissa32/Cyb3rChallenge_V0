"use client"

import { CheckCircle2, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface GenerationStepsProps {
  currentStep: string
  progress?: number  // Optional progress percentage (0-100)
}

// Map progress percentage to step index
const getStepIndexFromProgress = (progress: number, message?: string): number => {
  // Use message to determine step if available
  if (message) {
    const lowerMessage = message.toLowerCase()
    if (lowerMessage.includes('investigando') || lowerMessage.includes('researching')) {
      return 0 // Research step
    }
    if (lowerMessage.includes('generando') || lowerMessage.includes('generating')) {
      return 3 // Generation step
    }
    if (lowerMessage.includes('guardando') || lowerMessage.includes('saving')) {
      return 5 // Saving step
    }
    if (lowerMessage.includes('exitosamente') || lowerMessage.includes('complete')) {
      return 6 // Complete step
    }
  }
  
  // Fallback to progress percentage
  if (progress < 20) return 0
  if (progress < 40) return 1
  if (progress < 60) return 2
  if (progress < 80) return 3
  if (progress < 90) return 4
  if (progress < 100) return 5
  return 6
}

const ALL_STEPS = [
  "Recopilando información en OWASP Top Ten",
  "Revisando fuentes de CVE recientes",
  "Consultando bases de datos de vulnerabilidades",
  "Diseñando el escenario y generando preguntas",
  "Revisando contenido",
  "Guardando challenge",
  "Challenge generado exitosamente",
]

export function GenerationSteps({ currentStep, progress }: GenerationStepsProps) {
  // Try to get step index from progress if available, otherwise use currentStep string
  let currentStepIndex: number
  if (progress !== undefined) {
    currentStepIndex = getStepIndexFromProgress(progress, currentStep)
  } else {
    currentStepIndex = ALL_STEPS.findIndex((step) => step === currentStep)
  }
  
  const completedSteps = currentStepIndex >= 0 ? currentStepIndex : 0

  return (
    <div className="flex flex-col h-full items-center justify-center p-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h2 className="text-2xl font-semibold font-mono mb-2">Generating Challenge</h2>
          <p className="text-sm text-muted-foreground">
            Creating your personalized cybersecurity challenge
          </p>
        </div>

        <div className="space-y-4">
          {ALL_STEPS.map((step, index) => {
            const isCompleted = index < completedSteps
            const isCurrent = index === currentStepIndex
            const isPending = index > currentStepIndex

            return (
              <div
                key={step}
                className={cn(
                  "flex items-center gap-4 p-4 rounded-lg border transition-all duration-300",
                  isCompleted && "border-accent/25 bg-accent/5",
                  isCurrent && "border-accent/50 bg-accent/10",
                  isPending && "border-border bg-muted/30 opacity-50"
                )}
              >
                <div className="flex-shrink-0">
                  {isCompleted ? (
                    <CheckCircle2 className="w-5 h-5 text-accent" />
                  ) : isCurrent ? (
                    <Loader2 className="w-5 h-5 text-accent animate-spin" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30" />
                  )}
                </div>
                <div className="flex-1">
                  <p
                    className={cn(
                      "text-sm",
                      isCompleted && "text-foreground",
                      isCurrent && "text-accent font-medium",
                      isPending && "text-muted-foreground"
                    )}
                  >
                    {step}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        <div className="text-center">
          <p className="text-xs text-muted-foreground">
            This may take a few moments...
          </p>
        </div>
      </div>
    </div>
  )
}
