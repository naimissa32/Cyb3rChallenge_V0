"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ShieldCheck, AlertTriangle } from "lucide-react"

import { Button } from "@/components/ui/button"

interface Props {
  token: string
}

interface JoinResponse {
  success: boolean
  error?: { message: string }
}

export function JoinTeamCard({ token }: Props): React.ReactElement {
  const router = useRouter()
  const [isJoining, setIsJoining] = useState(false)
  const [isInvalid, setIsInvalid] = useState(false)

  async function handleJoin(): Promise<void> {
    setIsJoining(true)
    try {
      const res = await fetch("/api/team/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      })
      const json = (await res.json()) as JoinResponse

      if (!json.success) {
        setIsInvalid(true)
        toast.error(json.error?.message ?? "Invitacion invalida o expirada")
        return
      }

      toast.success("Te uniste al equipo correctamente")
      router.push("/team")
    } catch {
      toast.error("Error de red. Intenta de nuevo.")
    } finally {
      setIsJoining(false)
    }
  }

  if (isInvalid) {
    return (
      <div className="w-full max-w-sm rounded-lg border border-red-500/20 bg-[#0d0d0f] p-8 flex flex-col items-center gap-6 text-center">
        <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6 text-red-400" />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="font-mono text-lg text-zinc-100">Invitacion invalida</h1>
          <p className="font-sans text-sm text-zinc-500">
            Este link de invitacion es invalido o ya expiro. Solicita uno nuevo a tu administrador de equipo.
          </p>
        </div>
        <Button
          variant="ghost"
          onClick={() => router.push("/")}
          className="font-mono text-sm text-zinc-500 hover:text-zinc-300 transition-colors duration-200"
        >
          Volver al inicio
        </Button>
      </div>
    )
  }

  return (
    <div className="w-full max-w-sm rounded-lg border border-white/5 bg-[#0d0d0f] p-8 flex flex-col items-center gap-6 text-center">
      <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center border border-green-500/20">
        <ShieldCheck className="w-6 h-6 text-green-500" />
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="font-mono text-lg text-zinc-100 tracking-tight">
          Aceptar invitacion al equipo
        </h1>
        <p className="font-sans text-sm text-zinc-500">
          Has sido invitado a unirte a un equipo en Cyb3rChallenge. Acepta para colaborar en challenges y competencias.
        </p>
      </div>

      <div className="flex flex-col gap-3 w-full">
        <Button
          onClick={handleJoin}
          disabled={isJoining}
          className="w-full bg-green-500 hover:bg-green-400 text-black font-mono font-semibold transition-colors duration-200 disabled:opacity-40"
        >
          {isJoining ? "Uniendome..." : "Unirme al equipo"}
        </Button>
        <Button
          variant="ghost"
          onClick={() => router.push("/")}
          disabled={isJoining}
          className="w-full font-mono text-sm text-zinc-600 hover:text-zinc-400 transition-colors duration-200"
        >
          Cancelar
        </Button>
      </div>
    </div>
  )
}
