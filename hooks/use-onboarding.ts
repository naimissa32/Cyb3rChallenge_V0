"use client"

/**
 * Hook for managing the 4-step onboarding flow state.
 *
 * Step 1: Role     (micro-rol técnico)
 * Step 2: Context  (tipo de organización)
 * Step 3: Stack    (tecnologías, opcional)
 * Step 4: Experience (seniority) + PreferredFormat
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
  isComplete: boolean
  isSaving: boolean
  setRole: (role: UserRole) => void
  setContext: (context: CompanyContext) => void
  toggleStack: (stack: TechStack) => void
  setExperience: (exp: ExperienceLevel) => void
  setPreferredFormat: (format: PreferredFormat) => void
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

  const canProceed =
    (step === 1 && !!profile.roleId) ||
    (step === 2 && !!profile.contextId) ||
    step === 3 || // Stack is optional
    (step === 4 && !!profile.experienceLevel)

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
    profile.roleId &&
    profile.contextId &&
    profile.experienceLevel &&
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
          roleId: profile.roleId,
          contextId: profile.contextId,
          stack: profile.stack ?? [],
          experienceLevel: profile.experienceLevel,
          defaultDifficulty: profile.defaultDifficulty,
          preferredFormat: profile.preferredFormat ?? "terminal",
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
    setPreferredFormat,
    nextStep,
    prevStep,
    goToStep,
    save,
    canProceed,
  }
}
