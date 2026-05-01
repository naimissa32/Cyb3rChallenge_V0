"use client"

/**
 * Onboarding Page — 4-step flow to personalize challenge recommendations.
 *
 * Steps: Role → Context → Stack → Experience
 * After completion: saves profile and redirects to dashboard.
 */

import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { useOnboarding } from "@/hooks/use-onboarding"
import { StepRole } from "@/components/onboarding/step-role"
import { StepContext } from "@/components/onboarding/step-context"
import { StepStack } from "@/components/onboarding/step-stack"
import { StepExperience } from "@/components/onboarding/step-experience"

export default function OnboardingPage() {
  const router = useRouter()
  const {
    step,
    profile,
    isSaving,
    setRole,
    setContext,
    toggleStack,
    setExperience,
    setPreferredFormat,
    nextStep,
    prevStep,
    save,
    canProceed,
    isComplete,
  } = useOnboarding()

  async function handleFinish() {
    const success = await save()
    if (success) {
      toast.success("Perfil guardado")
      router.push("/simulation/dashboard")
    } else {
      toast.error("Error al guardar el perfil")
    }
  }

  function handleSkipStack() {
    nextStep()
  }

  const isLastStep = step === 4

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#060608] p-4">
      <div className="w-full max-w-lg space-y-8">
        {/* Progress indicator */}
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={cn(
                  "h-1.5 w-8 rounded-full transition-all duration-300",
                  s <= step ? "bg-green-500" : "bg-white/10"
                )}
              />
            </div>
          ))}
          <span className="ml-auto text-xs font-mono text-zinc-500">
            {String(step).padStart(2, "0")} / 04
          </span>
        </div>

        {/* Step content */}
        <div className="min-h-[360px]">
          {step === 1 && (
            <StepRole selected={profile.roleId} onSelect={setRole} />
          )}
          {step === 2 && (
            <StepContext selected={profile.contextId} onSelect={setContext} />
          )}
          {step === 3 && (
            <StepStack
              selected={profile.stack ?? []}
              onToggle={toggleStack}
            />
          )}
          {step === 4 && (
            <StepExperience
              selected={profile.experienceLevel}
              selectedFormat={profile.preferredFormat}
              onSelect={setExperience}
              onSelectFormat={setPreferredFormat}
            />
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <div>
            {step > 1 && (
              <button
                type="button"
                onClick={prevStep}
                className="flex items-center gap-2 text-sm text-zinc-500 hover:text-white transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Atrás
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {step === 3 && (
              <button
                type="button"
                onClick={handleSkipStack}
                className="text-sm text-zinc-500 hover:text-white transition-colors"
              >
                Saltar
              </button>
            )}

            {isLastStep ? (
              <button
                type="button"
                onClick={handleFinish}
                disabled={!isComplete || isSaving}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-mono font-medium transition-all duration-200",
                  isComplete && !isSaving
                    ? "bg-green-500 text-black hover:bg-green-400"
                    : "bg-white/5 text-zinc-600 cursor-not-allowed"
                )}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    Empezar
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={nextStep}
                disabled={!canProceed}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-mono font-medium transition-all duration-200",
                  canProceed
                    ? "bg-green-500 text-black hover:bg-green-400"
                    : "bg-white/5 text-zinc-600 cursor-not-allowed"
                )}
              >
                Continuar
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
