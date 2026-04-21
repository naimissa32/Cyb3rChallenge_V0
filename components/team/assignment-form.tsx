"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, Info } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import type { TeamMember, TeamWithMembers } from "@/types/team"
import type { ApiResponse } from "@/types/api"

interface FormState {
  scenarioId: string
  title: string
  description: string
  dueAt: string
  memberIds: string[]
}

const INITIAL_FORM: FormState = {
  scenarioId: "",
  title: "",
  description: "",
  dueAt: "",
  memberIds: [],
}

export function AssignmentForm() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [teamId, setTeamId] = useState<string | null>(null)
  const [members, setMembers] = useState<TeamMember[]>([])
  // Pre-fill scenarioId from query param (set when coming from debrief "Asignar al equipo")
  const [form, setForm] = useState<FormState>({
    ...INITIAL_FORM,
    scenarioId: searchParams.get("scenarioId") ?? "",
  })
  const [isLoadingTeam, setIsLoadingTeam] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [teamError, setTeamError] = useState<string | null>(null)

  useEffect(() => {
    async function loadTeam() {
      setIsLoadingTeam(true)
      setTeamError(null)

      try {
        const res = await fetch("/api/team")
        const json = (await res.json()) as ApiResponse<TeamWithMembers>

        if (!json.success) {
          setTeamError("No se encontró un equipo asociado a tu cuenta.")
          return
        }

        setTeamId(json.data.id)
        setMembers(json.data.members)
      } catch {
        setTeamError("Error de conexión. Intentá de nuevo.")
      } finally {
        setIsLoadingTeam(false)
      }
    }

    void loadTeam()
  }, [])

  function handleMemberToggle(userId: string): void {
    setForm((prev) => ({
      ...prev,
      memberIds: prev.memberIds.includes(userId)
        ? prev.memberIds.filter((id) => id !== userId)
        : [...prev.memberIds, userId],
    }))
  }

  function handleSelectAll(): void {
    const allIds = members.map((m) => m.userId)
    setForm((prev) => ({
      ...prev,
      memberIds: prev.memberIds.length === allIds.length ? [] : allIds,
    }))
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault()

    if (!teamId) return

    if (!form.scenarioId.trim()) {
      toast.error("El ID del escenario es obligatorio.")
      return
    }

    if (form.memberIds.length === 0) {
      toast.error("Seleccioná al menos un miembro.")
      return
    }

    setIsSubmitting(true)

    try {
      const body = {
        scenarioId: form.scenarioId.trim(),
        memberIds: form.memberIds,
        title: form.title.trim() || undefined,
        description: form.description.trim() || undefined,
        // Convert datetime-local (no TZ) to full ISO 8601 with UTC offset
        dueAt: form.dueAt ? new Date(form.dueAt).toISOString() : undefined,
      }

      const res = await fetch(`/api/team/${teamId}/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      const json = (await res.json()) as ApiResponse<unknown>

      if (!json.success) {
        const errorMessage =
          "error" in json ? json.error.message : "No se pudo crear el assignment."
        toast.error(errorMessage)
        return
      }

      toast.success("Challenge asignado correctamente.")
      router.push("/team/assignments")
    } catch {
      toast.error("Error de conexión. Intentá de nuevo.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div>
      {/* Back link */}
      <Link
        href="/team/assignments"
        className="inline-flex items-center gap-2 text-xs font-mono text-white/40 hover:text-white/70 transition-colors duration-200 mb-8"
      >
        <ArrowLeft className="w-3 h-3" />
        Volver a assignments
      </Link>

      {/* Header */}
      <div className="mb-8">
        <h1 className="font-mono text-xl font-semibold text-white">Asignar challenge</h1>
        <p className="font-sans text-sm text-white/40 mt-1">
          Asigná un escenario a los miembros de tu equipo.
        </p>
      </div>

      {teamError ? (
        <div className="bg-[#0d0d0f] border border-red-500/20 rounded-lg p-6 text-center">
          <p className="font-sans text-sm text-red-400">{teamError}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Scenario ID */}
          <div className="bg-[#0d0d0f] border border-white/5 rounded-lg p-6 space-y-4">
            <h2 className="font-mono text-sm font-medium text-white">Escenario</h2>

            <div className="space-y-2">
              <Label htmlFor="scenarioId" className="font-mono text-xs text-white/60">
                ID del escenario <span className="text-green-400">*</span>
              </Label>
              <Input
                id="scenarioId"
                value={form.scenarioId}
                onChange={(e) => setForm((prev) => ({ ...prev, scenarioId: e.target.value }))}
                placeholder="ej. ransomware-hospital-2024"
                className="bg-[#060608] border-white/10 font-mono text-sm text-white placeholder:text-white/20 focus-visible:ring-green-500/30 focus-visible:border-green-500/40"
                required
              />
              <div className="flex items-start gap-1.5 text-xs font-sans text-white/30">
                <Info className="w-3 h-3 mt-0.5 shrink-0" />
                <span>
                  Encontrá el ID del escenario en la URL:{" "}
                  <span className="font-mono text-white/40">/simulation/[ID]/brief</span>
                </span>
              </div>
            </div>
          </div>

          {/* Optional fields */}
          <div className="bg-[#0d0d0f] border border-white/5 rounded-lg p-6 space-y-4">
            <h2 className="font-mono text-sm font-medium text-white">Detalles opcionales</h2>

            <div className="space-y-2">
              <Label htmlFor="title" className="font-mono text-xs text-white/60">
                Título personalizado
              </Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Dejalo vacío para usar el título del escenario"
                className="bg-[#060608] border-white/10 font-mono text-sm text-white placeholder:text-white/20 focus-visible:ring-green-500/30 focus-visible:border-green-500/40"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="font-mono text-xs text-white/60">
                Contexto para el equipo
              </Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Instrucciones adicionales o contexto para los miembros..."
                rows={3}
                className="bg-[#060608] border-white/10 font-mono text-sm text-white placeholder:text-white/20 focus-visible:ring-green-500/30 focus-visible:border-green-500/40 resize-none"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dueAt" className="font-mono text-xs text-white/60">
                Fecha límite
              </Label>
              <Input
                id="dueAt"
                type="datetime-local"
                value={form.dueAt}
                onChange={(e) => setForm((prev) => ({ ...prev, dueAt: e.target.value }))}
                className="bg-[#060608] border-white/10 font-mono text-sm text-white focus-visible:ring-green-500/30 focus-visible:border-green-500/40"
              />
            </div>
          </div>

          {/* Members */}
          <div className="bg-[#0d0d0f] border border-white/5 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-sm font-medium text-white">
                Miembros <span className="text-green-400">*</span>
              </h2>
              {members.length > 0 && (
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="text-xs font-mono text-white/40 hover:text-white/70 transition-colors duration-200"
                >
                  {form.memberIds.length === members.length
                    ? "Deseleccionar todos"
                    : "Seleccionar todos"}
                </button>
              )}
            </div>

            {isLoadingTeam ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded bg-white/5 animate-pulse" />
                    <div className="h-3 w-40 rounded bg-white/5 animate-pulse" />
                  </div>
                ))}
              </div>
            ) : members.length === 0 ? (
              <p className="font-sans text-sm text-white/40">
                Tu equipo no tiene miembros todavía.
              </p>
            ) : (
              <div className="space-y-3">
                {members.map((member) => (
                  <div key={member.userId} className="flex items-center gap-3">
                    <Checkbox
                      id={`member-${member.userId}`}
                      checked={form.memberIds.includes(member.userId)}
                      onCheckedChange={() => handleMemberToggle(member.userId)}
                      className="border-white/20 data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500"
                    />
                    <Label
                      htmlFor={`member-${member.userId}`}
                      className="cursor-pointer font-sans text-sm text-white/70 hover:text-white transition-colors duration-200"
                    >
                      {member.displayName ?? member.email ?? member.userId}
                      {member.role === "owner" && (
                        <span className="ml-2 text-xs font-mono text-white/30">(owner)</span>
                      )}
                    </Label>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              asChild
              className="font-mono text-sm text-white/40 hover:text-white/70"
            >
              <Link href="/team/assignments">Cancelar</Link>
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isLoadingTeam || !teamId}
              className="bg-green-500 hover:bg-green-400 text-black font-mono text-sm font-semibold disabled:opacity-40 transition-colors duration-200"
            >
              {isSubmitting ? "Asignando..." : "Asignar challenge"}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
