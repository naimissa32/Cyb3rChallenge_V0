"use client"

import { useState, useEffect } from "react"
import { MessageSquare, Sparkles, CheckCircle2, Play, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

const demoSteps = [
  {
    id: 1,
    title: "Describe Your Challenge",
    description: "Tell the AI what you need. For example: 'Create a challenge about AWS IAM vulnerabilities'",
    icon: MessageSquare,
    duration: 2000,
  },
  {
    id: 2,
    title: "AI Gathers Intelligence",
    description: "Our AI searches current threat databases, CVE reports, and security advisories",
    icon: Sparkles,
    duration: 2500,
  },
  {
    id: 3,
    title: "Challenge Generated",
    description: "Get a complete challenge with realistic scenarios, questions, and explanations",
    icon: CheckCircle2,
    duration: 2000,
  },
  {
    id: 4,
    title: "Review & Customize",
    description: "Edit, refine, or regenerate any part of the challenge to match your needs",
    icon: Play,
    duration: 2000,
  },
]

export function ChallengeDemo() {
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isComplete, setIsComplete] = useState(false)

  useEffect(() => {
    if (!isPlaying) return

    let timeout: NodeJS.Timeout
    const step = demoSteps[currentStep]

    timeout = setTimeout(() => {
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
            Create a Challenge in Seconds
          </h2>
          <p className="text-lg text-muted-foreground">
            See how easy it is to generate personalized cybersecurity challenges with AI
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-2xl border border-border/60 bg-card/50 p-8 sm:p-12">
            <div className="flex items-center justify-between mb-12">
              {demoSteps.map((step, index) => {
                const isActive = currentStep === index
                const isCompleted = currentStep > index
                const StepIcon = step.icon

                return (
                  <div key={step.id} className="flex-1 flex flex-col items-center">
                    <div className="flex items-center w-full">
                      {index < demoSteps.length - 1 && (
                        <div
                          className={cn(
                            "flex-1 h-0.5 mx-2 transition-all duration-500",
                            isCompleted ? "bg-accent" : "bg-border"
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
                            isCompleted ? "bg-accent" : "bg-border"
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
                  <h3 className="font-mono text-xl font-semibold">Ready to see it in action?</h3>
                  <p className="text-muted-foreground">
                    Click play to watch the challenge creation process
                  </p>
                  <button
                    onClick={handlePlay}
                    className="mt-6 px-6 py-3 bg-accent hover:bg-accent/90 text-white rounded-lg font-medium transition-all duration-300 flex items-center gap-2 mx-auto"
                  >
                    <Play className="h-4 w-4" />
                    Play Demo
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
                  <h3 className="font-mono text-xl font-semibold">Challenge Ready!</h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Your personalized cybersecurity challenge is ready to train your team
                  </p>
                  <div className="flex gap-4 justify-center mt-6">
                    <button
                      onClick={handleReset}
                      className="px-6 py-3 border border-border hover:bg-card rounded-lg font-medium transition-all duration-300"
                    >
                      Reset
                    </button>
                    <button
                      onClick={handlePlay}
                      className="px-6 py-3 bg-accent hover:bg-accent/90 text-white rounded-lg font-medium transition-all duration-300 flex items-center gap-2"
                    >
                      Play Again
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-12 grid sm:grid-cols-3 gap-6">
            <div className="text-center p-6 rounded-lg border border-border/60 bg-card/30">
              <p className="font-mono text-2xl font-bold text-accent mb-2">Seconds</p>
              <p className="text-sm text-muted-foreground">To generate a challenge</p>
            </div>
            <div className="text-center p-6 rounded-lg border border-border/60 bg-card/30">
              <p className="font-mono text-2xl font-bold text-accent mb-2">Real-Time</p>
              <p className="text-sm text-muted-foreground">Threat intelligence updates</p>
            </div>
            <div className="text-center p-6 rounded-lg border border-border/60 bg-card/30">
              <p className="font-mono text-2xl font-bold text-accent mb-2">100%</p>
              <p className="text-sm text-muted-foreground">Customizable content</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
