"use client"

/**
 * Hook for managing the 5-step onboarding flow state.
 *
 * Step 1: Role      (micro-rol técnico)
 * Step 2: Seniority (experienceLevel) + PreferredFormat
 * Step 3: Context   (tipo y tamaño de organización)
 * Step 4: Stack     (tecnologías, opcional)
 * Step 5: Objetivo  (primer tema a practicar — determina redirect inicial)
 */

import { useState, useCallback } from "react"
import type {
  OnboardingStep,
  OnboardingProfile,
  UserRole,
  CompanyContext,
  TechStack,
  ExperienceLevel,
  PreferredFormat,
} from "@/types/onboarding"

const SENIORITY_TO_DIFFICULTY: Record<ExperienceLevel, "easy" | "medium" | "hard"> = {
  junior: "easy",
  ssr:    "medium",
  sr:     "hard",
  expert: "hard",
}

interface UseOnboardingReturn {
  step: OnboardingStep
  profile: Partial<OnboardingProfile>
  firstTopic: string | undefined
  isComplete: boolean
  isSaving: boolean
  setRole: (role: UserRole) => void
  setContext: (context: CompanyContext) => void
  toggleStack: (stack: TechStack) => void
  setExperience: (exp: ExperienceLevel) => void
  setPreferredFormat: (format: PreferredFormat) => void
  setFirstTopic: (topic: string) => void
  nextStep: () => void
  prevStep: () => void
  goToStep: (step: OnboardingStep) => void
  save: () => Promise<boolean>
  canProceed: boolean
}

export function useOnboarding(): UseOnboardingReturn {
  const [step, setStep] = useState<OnboardingStep>(1)
  const [profile, setProfile] = useState<Partial<OnboardingProfile>>({})
  const [firstTopic, setFirstTopicState] = useState<string | undefined>(undefined)
  const [isSaving, setIsSaving] = useState(false)

  const setRole = useCallback((role: UserRole) => {
    setProfile((prev) => ({ ...prev, roleId: role }))
  }, [])

  const setContext = useCallback((context: CompanyContext) => {
    setProfile((prev) => ({ ...prev, contextId: context }))
  }, [])

  const toggleStack = useCallback((stack: TechStack) => {
    setProfile((prev) => {
      const current = prev.stack ?? []
      const exists = current.includes(stack)
      return {
        ...prev,
        stack: exists ? current.filter((s) => s !== stack) : [...current, stack],
      }
    })
  }, [])

  const setExperience = useCallback((exp: ExperienceLevel) => {
    setProfile((prev) => ({
      ...prev,
      experienceLevel: exp,
      defaultDifficulty: SENIORITY_TO_DIFFICULTY[exp],
    }))
  }, [])

  const setPreferredFormat = useCallback((format: PreferredFormat) => {
    setProfile((prev) => ({ ...prev, preferredFormat: format }))
  }, [])

  const setFirstTopic = useCallback((topic: string) => {
    setFirstTopicState(topic)
  }, [])

  const canProceed =
    (step === 1 && !!profile.roleId) ||
    (step === 2 && !!profile.experienceLevel) ||
    (step === 3 && !!profile.contextId) ||
    step === 4 ||  // Stack es opcional — siempre se puede avanzar
    (step === 5 && !!firstTopic)

  const nextStep = useCallback(() => {
    if (step < 5) setStep((s) => (s + 1) as OnboardingStep)
  }, [step])

  const prevStep = useCallback(() => {
    if (step > 1) setStep((s) => (s - 1) as OnboardingStep)
  }, [step])

  const goToStep = useCallback((s: OnboardingStep) => {
    setStep(s)
  }, [])

  const isComplete = !!(
    profile.roleId &&
    profile.experienceLevel &&
    profile.contextId &&
    firstTopic
  )

  const save = useCallback(async (): Promise<boolean> => {
    if (!isComplete) return false
    setIsSaving(true)

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roleId:            profile.roleId,
          contextId:         profile.contextId,
          stack:             profile.stack ?? [],
          experienceLevel:   profile.experienceLevel,
          defaultDifficulty: profile.defaultDifficulty,
          preferredFormat:   profile.preferredFormat ?? "terminal",
        }),
      })

      return res.ok
    } catch {
      return false
    } finally {
      setIsSaving(false)
    }
  }, [isComplete, profile])

  return {
    step,
    profile,
    firstTopic,
    isComplete,
    isSaving,
    setRole,
    setContext,
    toggleStack,
    setExperience,
    setPreferredFormat,
    setFirstTopic,
    nextStep,
    prevStep,
    goToStep,
    save,
    canProceed,
  }
}
