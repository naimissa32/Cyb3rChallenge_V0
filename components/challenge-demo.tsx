"use client"

import { useState, useEffect } from "react"
import { BookOpen, Shield, BarChart3, Play, ArrowRight, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"

const demoSteps = [
  {
    id: 1,
    title: "Elegís un challenge del catálogo",
    description: "Filtrá por categoría (ransomware, phishing, supply chain), dificultad o mood. Cada challenge está basado en amenazas reales documentadas.",
    icon: BookOpen,
    duration: 2500,
  },
  {
    id: 2,
    title: "Vivís la simulación de IR",
    description: "Tu Security Lead te presenta el incidente. Tomás decisiones en tiempo real: qué contener, a quién notificar, qué evidencia recolectar.",
    icon: Shield,
    duration: 2500,
  },
  {
    id: 3,
    title: "Recibís tu Debrief y Skill Profile",
    description: "Al terminar, ves tu score, la Decision Timeline completa y cómo evolucionaron tus 5 dimensiones de seguridad con esta simulación.",
    icon: BarChart3,
    duration: 2000,
  },
]

export function ChallengeDemo() {
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isComplete, setIsComplete] = useState(false)

  useEffect(() => {
    if (!isPlaying) return

    const step = demoSteps[currentStep]

    const timeout = setTimeout(() => {
      if (currentStep < demoSteps.length - 1) {
        setCurrentStep(currentStep + 1)
      } else {
        setIsComplete(true)
        setIsPlaying(false)
      }
    }, step.duration)

    return () => clearTimeout(timeout)
  }, [currentStep, isPlaying])

  const handlePlay = () => {
    setCurrentStep(0)
    setIsComplete(false)
    setIsPlaying(true)
  }

  const handleReset = () => {
    setCurrentStep(0)
    setIsComplete(false)
    setIsPlaying(false)
  }

  return (
    <section id="how-it-works" className="py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl lg:text-center mb-16">
          <h2 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl text-balance mb-4">
            Cómo funciona una simulación
          </h2>
          <p className="text-lg text-muted-foreground">
            Desde elegir el challenge hasta recibir tu debrief — todo en minutos, sin configuración previa
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-2xl border border-border/60 bg-card/50 p-8 sm:p-12">
            <div className="flex items-center justify-between mb-12">
              {demoSteps.map((step, index) => {
                const isActive = currentStep === index
                const isCompleted = currentStep > index || isComplete
                const StepIcon = step.icon

                return (
                  <div key={step.id} className="flex-1 flex flex-col items-center">
                    <div className="flex items-center w-full">
                      {index > 0 && (
                        <div
                          className={cn(
                            "flex-1 h-0.5 mx-2 transition-all duration-500",
                            isCompleted && index <= currentStep ? "bg-accent" : currentStep >= index ? "bg-accent" : "bg-border"
                          )}
                        />
                      )}
                      <div
                        className={cn(
                          "relative flex items-center justify-center w-12 h-12 rounded-full border-2 transition-all duration-300",
                          isActive
                            ? "border-accent bg-accent/10 scale-110"
                            : isCompleted
                            ? "border-accent bg-accent/5"
                            : "border-border bg-background"
                        )}
                      >
                        <StepIcon
                          className={cn(
                            "h-5 w-5 transition-colors duration-300",
                            isActive || isCompleted ? "text-accent" : "text-muted-foreground"
                          )}
                        />
                        {isActive && (
                          <div className="absolute inset-0 rounded-full bg-accent/20 animate-pulse" />
                        )}
                      </div>
                      {index < demoSteps.length - 1 && (
                        <div
                          className={cn(
                            "flex-1 h-0.5 mx-2 transition-all duration-500",
                            currentStep > index || isComplete ? "bg-accent" : "bg-border"
                          )}
                        />
                      )}
                    </div>
                    <div className="mt-4 text-center max-w-[120px]">
                      <p
                        className={cn(
                          "text-xs font-medium transition-colors duration-300",
                          isActive || isCompleted ? "text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {step.title}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="min-h-[200px] flex items-center justify-center">
              {!isPlaying && !isComplete && (
                <div className="text-center space-y-4">
                  <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 mb-4">
                    <Play className="h-8 w-8 text-accent" />
                  </div>
                  <h3 className="font-mono text-xl font-semibold">Ver cómo funciona</h3>
                  <p className="text-muted-foreground">
                    Presioná play para ver el flujo completo de una simulación de IR
                  </p>
                  <button
                    onClick={handlePlay}
                    className="mt-6 px-6 py-3 bg-accent hover:bg-accent/90 text-white rounded-lg font-medium transition-all duration-300 flex items-center gap-2 mx-auto"
                  >
                    <Play className="h-4 w-4" />
                    Iniciar demo
                  </button>
                </div>
              )}

              {isPlaying && (() => {
                const CurrentStepIcon = demoSteps[currentStep].icon
                return (
                  <div className="text-center space-y-4 w-full">
                    <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 mb-4">
                      <CurrentStepIcon className="h-8 w-8 text-accent" />
                    </div>
                    <h3 className="font-mono text-xl font-semibold">
                      {demoSteps[currentStep].title}
                    </h3>
                    <p className="text-muted-foreground max-w-md mx-auto">
                      {demoSteps[currentStep].description}
                    </p>
                    <div className="mt-6 flex justify-center">
                      <div className="h-1 w-48 bg-border rounded-full overflow-hidden">
                        <div
                          className="h-full bg-accent rounded-full transition-all duration-300"
                          style={{
                            width: `${((currentStep + 1) / demoSteps.length) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )
              })()}

              {isComplete && (
                <div className="text-center space-y-4">
                  <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 mb-4">
                    <CheckCircle2 className="h-8 w-8 text-accent" />
                  </div>
                  <h3 className="font-mono text-xl font-semibold">Simulacion completada</h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Tu equipo recibe el debrief completo con score, Decision Timeline y Skill Profile actualizado
                  </p>
                  <div className="flex gap-4 justify-center mt-6">
                    <button
                      onClick={handleReset}
                      className="px-6 py-3 border border-border hover:bg-card rounded-lg font-medium transition-all duration-300"
                    >
                      Reiniciar
                    </button>
                    <button
                      onClick={handlePlay}
                      className="px-6 py-3 bg-accent hover:bg-accent/90 text-white rounded-lg font-medium transition-all duration-300 flex items-center gap-2"
                    >
                      Ver de nuevo
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-12 grid sm:grid-cols-3 gap-6">
            <div className="text-center p-6 rounded-lg border border-border/60 bg-card/30">
              <p className="font-mono text-2xl font-bold text-accent mb-2">Sin setup</p>
              <p className="text-sm text-muted-foreground">No VMs, no labs, no configuracion</p>
            </div>
            <div className="text-center p-6 rounded-lg border border-border/60 bg-card/30">
              <p className="font-mono text-2xl font-bold text-accent mb-2">CVEs reales</p>
              <p className="text-sm text-muted-foreground">Escenarios basados en amenazas documentadas</p>
            </div>
            <div className="text-center p-6 rounded-lg border border-border/60 bg-card/30">
              <p className="font-mono text-2xl font-bold text-accent mb-2">5 dimensiones</p>
              <p className="text-sm text-muted-foreground">Skill Profile detallado post-simulacion</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
