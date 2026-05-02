"use client"

/**
 * Onboarding — "The Recruitment Phase"
 *
 * Steps: Rol → Seniority → Stack (opcional) → Primer Objetivo
 * Finaliza con pantalla "A-ha Moment" con mensaje dinámico + CTA.
 */

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { useOnboarding } from "@/hooks/use-onboarding"
import { StepRole } from "@/components/onboarding/step-role"
import { StepExperience } from "@/components/onboarding/step-experience"
import { StepContext } from "@/components/onboarding/step-context"
import { StepStack } from "@/components/onboarding/step-stack"
import { StepObjective } from "@/components/onboarding/step-objective"
import { ROLE_CATALOG } from "@/lib/onboarding/role-catalog"

// ─── Labels ───────────────────────────────────────────────────────────────────

const STEP_SYSTEM_MSG: Record<number, string> = {
  1: "IDENTIFICANDO ROL OPERATIVO",
  2: "CALIBRANDO NIVEL DE AMENAZA",
  3: "VERIFICANDO CONTEXTO ORGANIZACIONAL",
  4: "MAPEANDO SUPERFICIE DE ATAQUE",
  5: "ASIGNANDO PRIMERA MISIÓN",
}

const SENIORITY_LABEL: Record<string, string> = {
  junior: "Junior Analyst",
  ssr:    "Semi Senior",
  sr:     "Senior",
  expert: "Expert",
}

const TOPIC_LABEL: Record<string, string> = {
  "ransomware":       "Ransomware Attack",
  "data-breach":      "Data Breach",
  "api-compromise":   "API Compromise",
  "cloud-breach":     "Cloud Misconfiguration",
  "supply-chain":     "Supply Chain Attack",
  "phishing-bec":     "Phishing / BEC",
}

// ─── A-ha Moment ─────────────────────────────────────────────────────────────

interface AhaMomentProps {
  roleId: string
  seniority: string
  topic: string
  stack: string[]
  onStart: () => void
}

function AhaMoment({ roleId, seniority, topic, stack, onStart }: AhaMomentProps) {
  const roleData  = ROLE_CATALOG[roleId]
  const roleName  = roleData?.name ?? roleId
  const senLabel  = SENIORITY_LABEL[seniority] ?? seniority
  const topLabel  = TOPIC_LABEL[topic] ?? topic
  const stackNote = stack.length > 0
    ? `El escenario incluirá tu entorno: ${stack.slice(0, 3).join(", ")}.`
    : "El equipo te espera en el canal de crisis."

  const [phase, setPhase] = useState(0)

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 250),
      setTimeout(() => setPhase(2), 700),
      setTimeout(() => setPhase(3), 1100),
      setTimeout(() => setPhase(4), 1400),
      setTimeout(() => setPhase(5), 2200),
      setTimeout(() => setPhase(6), 3200),
    ]
    return () => timers.forEach(clearTimeout)
  }, [])

  const line = (visible: boolean, delay = "") =>
    cn("transition-all duration-500", delay, visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2")

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6 py-16"
      style={{
        background: "#060608",
        backgroundImage:
          "radial-gradient(ellipse at 50% 20%, rgba(34,197,94,0.07) 0%, transparent 60%)",
      }}
    >
      <div className="w-full max-w-xl space-y-10">

        {/* Terminal block */}
        <div className="font-mono text-sm space-y-1.5 leading-relaxed">

          <p className={line(phase >= 1)}>
            <span className="text-zinc-600">sys@cyb3r:~$</span>{" "}
            <span className="text-zinc-400">validate-credentials --agent {roleId} --clearance {seniority}</span>
          </p>

          <p className={line(phase >= 2)}>
            <span className="text-zinc-600">{">"}</span>{" "}
            <span className="text-green-500 font-bold tracking-wider">
              ACCESO CONCEDIDO — NIVEL OPERATIVO
            </span>
          </p>

          <p className={cn(line(phase >= 3), "text-zinc-700 select-none")}>
            {"─".repeat(44)}
          </p>

          <div className={line(phase >= 3)}>
            <p className="text-zinc-400">
              OPERADOR<span className="text-zinc-700">{"........"}</span>
              <span className="text-white font-semibold">{senLabel} {roleName}</span>
            </p>
            <p className="text-zinc-400">
              DIFICULTAD<span className="text-zinc-700">{"......"}</span>
              <span className="text-white font-semibold">
                {{ junior: "Easy", ssr: "Medium", sr: "Hard", expert: "Hard" }[seniority] ?? "—"}
              </span>
            </p>
            <p className="text-zinc-400">
              PRIMERA MISIÓN<span className="text-zinc-700">{".."}</span>
              <span className="text-green-400 font-semibold">{topLabel}</span>
            </p>
          </div>

          <p className={cn(line(phase >= 3), "text-zinc-700 select-none")}>
            {"─".repeat(44)}
          </p>

          <p className={line(phase >= 4)}>
            <span className="text-zinc-600">{">"}</span>{" "}
            <span className="text-zinc-300">
              Entendido, <span className="text-white">{senLabel} {roleName}</span>.
              Generando tu primer incidente crítico de{" "}
              <span className="text-green-400">{topLabel}</span>...
            </span>
          </p>

          <p className={line(phase >= 5, "delay-75")}>
            <span className="text-zinc-600">{">"}</span>{" "}
            <span className="text-zinc-500">{stackNote}</span>
          </p>

          {phase < 6 && (
            <span className="inline-block w-2 h-4 bg-green-500 animate-pulse" />
          )}
        </div>

        {/* CTA */}
        <div className={cn("transition-all duration-700", phase >= 6 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4")}>
          <button
            type="button"
            onClick={onStart}
            className={cn(
              "w-full py-4 font-mono text-sm font-bold tracking-[2px] uppercase",
              "border border-green-500 text-green-400",
              "bg-green-500/8 hover:bg-green-500 hover:text-black",
              "transition-all duration-300",
            )}
          >
            INICIAR MI PRIMERA SIMULACIÓN →
          </button>
          <p className="mt-3 text-center font-mono text-[10px] text-zinc-700 tracking-widest">
            PODÉS ACTUALIZAR TU PERFIL DESDE EL DASHBOARD EN CUALQUIER MOMENTO
          </p>
        </div>

      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const router = useRouter()
  const {
    step,
    profile,
    firstTopic,
    isSaving,
    setRole,
    setContext,
    toggleStack,
    setExperience,
    setPreferredFormat,
    setFirstTopic,
    nextStep,
    prevStep,
    save,
    canProceed,
    isComplete,
  } = useOnboarding()

  const [showAha, setShowAha] = useState(false)

  async function handleFinish() {
    const success = await save()
    if (success) {
      setShowAha(true)
    } else {
      toast.error("Error al guardar el perfil. Intentá de nuevo.")
    }
  }

  function handleStart() {
    const topicParam = encodeURIComponent(TOPIC_LABEL[firstTopic ?? "ransomware"] ?? "ransomware")
    router.push(`/simulation/create?topic=${topicParam}`)
  }

  if (showAha) {
    return (
      <AhaMoment
        roleId={profile.roleId ?? "soc-analyst"}
        seniority={profile.experienceLevel ?? "ssr"}
        topic={firstTopic ?? "ransomware"}
        stack={profile.stack ?? []}
        onStart={handleStart}
      />
    )
  }

  const isLastStep = step === 5

  return (
    <div
      className="min-h-screen bg-[#060608] text-white"
      style={{
        backgroundImage: [
          "radial-gradient(ellipse at 50% 0%, rgba(34,197,94,0.05) 0%, transparent 55%)",
          "repeating-linear-gradient(0deg, transparent, transparent 79px, rgba(255,255,255,0.007) 80px)",
        ].join(","),
      }}
    >
      <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-2xl space-y-10">

          {/* Brand header */}
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="font-mono text-[10px] uppercase tracking-[5px] text-green-500/60">
                Cyb3rChallenge — Recruitment Protocol
              </span>
            </div>
            <p className="pl-4 font-mono text-[11px] text-zinc-600">
              Configurando acceso a la terminal de respuesta a incidentes.
              Validando credenciales operativas.
            </p>
          </div>

          {/* Progress segments — 5 pasos */}
          <div className="space-y-2">
            <div className="flex gap-1">
              {([1, 2, 3, 4, 5] as const).map((s) => (
                <div
                  key={s}
                  className={cn(
                    "h-[2px] flex-1 transition-all duration-500",
                    s < step  ? "bg-green-500" :
                    s === step ? "bg-green-500/50" :
                    "bg-white/[0.07]"
                  )}
                />
              ))}
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-zinc-600">
                {">"} {STEP_SYSTEM_MSG[step]}
              </span>
              <span className="font-mono text-[10px] text-zinc-700">
                {String(step).padStart(2, "0")}/05
              </span>
            </div>
          </div>

          {/* Step content */}
          <div className="min-h-[420px]">
            {step === 1 && (
              <StepRole selected={profile.roleId} onSelect={setRole} />
            )}
            {step === 2 && (
              <StepExperience
                selected={profile.experienceLevel}
                selectedFormat={profile.preferredFormat}
                onSelect={setExperience}
                onSelectFormat={setPreferredFormat}
              />
            )}
            {step === 3 && (
              <StepContext selected={profile.contextId} onSelect={setContext} />
            )}
            {step === 4 && (
              <StepStack selected={profile.stack ?? []} onToggle={toggleStack} />
            )}
            {step === 5 && (
              <StepObjective selected={firstTopic} onSelect={setFirstTopic} />
            )}
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between pt-2">
            <div>
              {step > 1 && (
                <button
                  type="button"
                  onClick={prevStep}
                  className="font-mono text-xs text-zinc-600 hover:text-zinc-300 transition-colors tracking-wider"
                >
                  ← VOLVER
                </button>
              )}
            </div>

            <div className="flex items-center gap-5">
              {step === 4 && (
                <button
                  type="button"
                  onClick={nextStep}
                  className="font-mono text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
                >
                  Saltar paso →
                </button>
              )}

              {isLastStep ? (
                <button
                  type="button"
                  onClick={handleFinish}
                  disabled={!isComplete || isSaving}
                  className={cn(
                    "font-mono text-xs px-8 py-3 border tracking-[2px] uppercase transition-all duration-300",
                    isComplete && !isSaving
                      ? "border-green-500 text-green-400 bg-green-500/8 hover:bg-green-500 hover:text-black"
                      : "border-white/10 text-zinc-600 cursor-not-allowed"
                  )}
                >
                  {isSaving ? "PROCESANDO..." : "CONFIRMAR ACCESO →"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={!canProceed}
                  className={cn(
                    "font-mono text-xs px-8 py-3 border tracking-[2px] uppercase transition-all duration-300",
                    canProceed
                      ? "border-green-500 text-green-400 bg-green-500/8 hover:bg-green-500 hover:text-black"
                      : "border-white/10 text-zinc-600 cursor-not-allowed"
                  )}
                >
                  PROCEDER →
                </button>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
