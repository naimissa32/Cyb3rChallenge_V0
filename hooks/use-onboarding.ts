"use client"

/**
 * Hook for managing the 4-step onboarding flow state.
 */

import { useState, useCallback } from "react"
import type {
  OnboardingStep,
  OnboardingProfile,
  UserRole,
  CompanyContext,
  TechStack,
  ExperienceLevel,
} from "@/types/onboarding"

const EXPERIENCE_TO_DIFFICULTY: Record<ExperienceLevel, "easy" | "medium" | "hard"> = {
  "less-than-1": "easy",
  "1-to-3": "easy",
  "3-to-5": "medium",
  "more-than-5": "hard",
}

interface UseOnboardingReturn {
  step: OnboardingStep
  profile: Partial<OnboardingProfile>
  isComplete: boolean
  isSaving: boolean
  setRole: (role: UserRole) => void
  setContext: (context: CompanyContext) => void
  toggleStack: (stack: TechStack) => void
  setExperience: (exp: ExperienceLevel) => void
  nextStep: () => void
  prevStep: () => void
  goToStep: (step: OnboardingStep) => void
  save: () => Promise<boolean>
  canProceed: boolean
}

export function useOnboarding(): UseOnboardingReturn {
  const [step, setStep] = useState<OnboardingStep>(1)
  const [profile, setProfile] = useState<Partial<OnboardingProfile>>({})
  const [isSaving, setIsSaving] = useState(false)

  const setRole = useCallback((role: UserRole) => {
    setProfile((prev) => ({ ...prev, role }))
  }, [])

  const setContext = useCallback((context: CompanyContext) => {
    setProfile((prev) => ({ ...prev, context }))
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
      experienceYears: exp,
      defaultDifficulty: EXPERIENCE_TO_DIFFICULTY[exp],
    }))
  }, [])

  const canProceed =
    (step === 1 && !!profile.role) ||
    (step === 2 && !!profile.context) ||
    (step === 3) || // Stack is optional
    (step === 4 && !!profile.experienceYears)

  const nextStep = useCallback(() => {
    if (step < 4) setStep((s) => (s + 1) as OnboardingStep)
  }, [step])

  const prevStep = useCallback(() => {
    if (step > 1) setStep((s) => (s - 1) as OnboardingStep)
  }, [step])

  const goToStep = useCallback((s: OnboardingStep) => {
    setStep(s)
  }, [])

  const isComplete = !!(
    profile.role &&
    profile.context &&
    profile.experienceYears &&
    profile.defaultDifficulty
  )

  const save = useCallback(async (): Promise<boolean> => {
    if (!isComplete) return false
    setIsSaving(true)

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: profile.role,
          context: profile.context,
          stack: profile.stack ?? [],
          experienceYears: profile.experienceYears,
          defaultDifficulty: profile.defaultDifficulty,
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
    isComplete,
    isSaving,
    setRole,
    setContext,
    toggleStack,
    setExperience,
    nextStep,
    prevStep,
    goToStep,
    save,
    canProceed,
  }
}
