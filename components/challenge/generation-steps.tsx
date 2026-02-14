"use client"

import { CheckCircle2, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface GenerationStepsProps {
  currentStep: string
}

const ALL_STEPS = [
  "Recopilando información en OWASP Top Ten",
  "Revisando fuentes de CVE recientes",
  "Consultando bases de datos de vulnerabilidades",
  "Diseñando el escenario",
  "Generando preguntas",
  "Revisando contenido",
  "Finalizando challenge",
]

export function GenerationSteps({ currentStep }: GenerationStepsProps) {
  const currentStepIndex = ALL_STEPS.findIndex((step) => step === currentStep)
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
