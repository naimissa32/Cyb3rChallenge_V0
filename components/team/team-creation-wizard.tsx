"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { TeamWithMembers } from "@/types/team"

interface Props {
  onCreated: (team: TeamWithMembers) => void
}

interface CreateTeamResponse {
  success: boolean
  data?: TeamWithMembers
  error?: {
    code: string
    message: string
  }
}

export function TeamCreationWizard({ onCreated }: Props): React.ReactElement {
  const router = useRouter()
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isForbidden, setIsForbidden] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault()

    if (!name.trim()) {
      toast.error("El nombre del equipo es obligatorio")
      return
    }

    setIsSubmitting(true)
    setIsForbidden(false)

    try {
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() || undefined }),
      })

      const json = (await res.json()) as CreateTeamResponse

      if (res.status === 403) {
        setIsForbidden(true)
        return
      }

      if (!json.success || !json.data) {
        toast.error(json.error?.message ?? "Error al crear el equipo")
        return
      }

      toast.success("Equipo creado correctamente")
      onCreated(json.data)
    } catch {
      toast.error("Error de red. Intenta de nuevo.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="rounded-lg border border-white/5 bg-[#0d0d0f] p-8 flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-mono text-2xl text-zinc-100 tracking-tight">
          Crear tu equipo
        </h1>
        <p className="font-sans text-sm text-zinc-500">
          Entrena con tu equipo de seguridad. Asigna challenges, compite y mide el progreso colectivo.
        </p>
      </div>

      {isForbidden && (
        <div className="rounded-md border border-red-500/20 bg-red-500/5 px-4 py-3 flex flex-col gap-1">
          <p className="font-mono text-sm text-red-400">
            Necesitas el Plan Team para crear un equipo.
          </p>
          <button
            type="button"
            onClick={() => router.push("/billing")}
            className="font-mono text-sm text-green-500 underline underline-offset-4 w-fit hover:text-green-400 transition-colors"
          >
            Hacer upgrade
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Label htmlFor="team-name" className="font-mono text-xs text-zinc-400 uppercase tracking-wider">
            Nombre del equipo <span className="text-red-400">*</span>
          </Label>
          <Input
            id="team-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="SOC Alpha"
            maxLength={64}
            disabled={isSubmitting}
            className={cn(
              "bg-[#060608] border-white/10 font-mono text-zinc-100 placeholder:text-zinc-700",
              "focus-visible:ring-green-500/30 focus-visible:border-green-500/40"
            )}
          />
          <p className="font-mono text-xs text-zinc-600">{name.length}/64</p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="team-description" className="font-mono text-xs text-zinc-400 uppercase tracking-wider">
            Descripcion <span className="text-zinc-600">(opcional)</span>
          </Label>
          <Textarea
            id="team-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Equipo de respuesta a incidentes del sector financiero..."
            maxLength={256}
            rows={3}
            disabled={isSubmitting}
            className={cn(
              "bg-[#060608] border-white/10 font-mono text-sm text-zinc-100 placeholder:text-zinc-700 resize-none",
              "focus-visible:ring-green-500/30 focus-visible:border-green-500/40"
            )}
          />
          <p className="font-mono text-xs text-zinc-600">{description.length}/256</p>
        </div>

        <Button
          type="submit"
          disabled={isSubmitting || !name.trim()}
          className="bg-green-500 hover:bg-green-400 text-black font-mono font-semibold transition-colors duration-200 disabled:opacity-40"
        >
          {isSubmitting ? "Creando..." : "Crear equipo"}
        </Button>
      </form>
    </div>
  )
}
