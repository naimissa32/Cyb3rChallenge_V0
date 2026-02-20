"use client"

import { useState } from "react"
import { ChallengeChat } from "./challenge-chat"
import { ChallengePreview } from "./challenge-preview"
import { GenerationSteps } from "./generation-steps"

export type ChallengeData = {
  id?: string
  title: string
  scenario: string
  questions: Question[]
  status: "idle" | "generating" | "preview" | "editing"
}

export type Question = {
  id: string
  type: "multiple-choice" | "open-ended"
  text: string
  options?: string[]
  correctAnswer?: string | number
  explanation: string
  validationCriteria?: string
}

export function ChallengeCreator() {
  const [challenge, setChallenge] = useState<ChallengeData | null>(null)
  const [generationStep, setGenerationStep] = useState<string | null>(null)
  const [generationProgress, setGenerationProgress] = useState<number | undefined>(undefined)
  const [isGenerating, setIsGenerating] = useState(false)

  const handleChallengeGenerated = (newChallenge: ChallengeData) => {
    setChallenge(newChallenge)
    setIsGenerating(false)
    setGenerationStep(null)
    setGenerationProgress(undefined)
  }

  const handleGenerationStart = (step: string) => {
    setIsGenerating(true)
    setGenerationStep(step)

    // Extract progress from step message (format: "Message (XX%)")
    const progressMatch = step.match(/\((\d+)%\)/)
    if (progressMatch) {
      setGenerationProgress(parseInt(progressMatch[1], 10))
    }
  }

  const handleChallengeUpdate = (updatedChallenge: ChallengeData) => {
    setChallenge(updatedChallenge)
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Left Panel - Chat */}
      <div className="w-full lg:w-1/2 border-r border-border flex flex-col">
        <div className="p-6 border-b border-border">
          <h1 className="text-2xl font-semibold font-mono">Create Challenge</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Describe your challenge and let AI help you create it
          </p>
        </div>
        <ChallengeChat
          onChallengeGenerated={handleChallengeGenerated}
          onGenerationStart={handleGenerationStart}
          isGenerating={isGenerating}
        />
      </div>

      {/* Right Panel - Preview/Editor */}
      <div className="hidden lg:flex lg:w-1/2 flex-col">
        {isGenerating && generationStep ? (
          <GenerationSteps currentStep={generationStep} progress={generationProgress} />
        ) : challenge ? (
          <ChallengePreview
            challenge={challenge}
            onChallengeUpdate={handleChallengeUpdate}
            onChallengeSaved={(challengeId) => {
              // Update challenge with saved ID
              setChallenge({ ...challenge, id: challengeId })
            }}
          />
        ) : (
          <div className="flex items-center justify-center h-full p-8">
            <div className="text-center max-w-md">
              <p className="text-muted-foreground text-lg">
                Start a conversation to create your challenge
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                The AI will guide you through the process and generate a personalized cybersecurity challenge
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
