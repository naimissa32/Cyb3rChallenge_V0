"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { TeamWithMembers } from "@/types/team"

interface Props {
  team: TeamWithMembers
  onMemberRemoved: (memberId: string) => void
}

interface RemoveResponse {
  success: boolean
  error?: { message: string }
}

export function MemberList({ team, onMemberRemoved }: Props): React.ReactElement {
  const [removingId, setRemovingId] = useState<string | null>(null)

  async function handleRemove(memberId: string): Promise<void> {
    setRemovingId(memberId)
    try {
      const res = await fetch(`/api/team/${team.id}/members/${memberId}`, {
        method: "DELETE",
      })
      const json = (await res.json()) as RemoveResponse

      if (!json.success) {
        toast.error(json.error?.message ?? "Error al remover el miembro")
        return
      }

      toast.success("Miembro removido del equipo")
      onMemberRemoved(memberId)
    } catch {
      toast.error("Error de red. Intenta de nuevo.")
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-mono text-xs text-zinc-500 uppercase tracking-wider">
        Miembros del equipo
      </h2>

      {team.members.length === 0 ? (
        <div className="rounded-lg border border-white/5 bg-[#0d0d0f] px-6 py-10 text-center">
          <p className="font-mono text-sm text-zinc-600">
            Todavia no hay miembros. Invita a tu equipo para empezar.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-white/5 bg-[#0d0d0f] divide-y divide-white/5">
          {team.members.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between px-6 py-4 gap-4"
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm text-zinc-100 truncate">
                    {member.displayName ?? member.email ?? member.userId}
                  </span>
                  <Badge
                    variant="outline"
                    className={
                      member.role === "owner"
                        ? "border-green-500/30 text-green-500 font-mono text-xs"
                        : "border-white/10 text-zinc-500 font-mono text-xs"
                    }
                  >
                    {member.role === "owner" ? "OWNER" : "MEMBER"}
                  </Badge>
                </div>
                {member.email && member.displayName && (
                  <span className="font-sans text-xs text-zinc-600 truncate">
                    {member.email}
                  </span>
                )}
                <span className="font-sans text-xs text-zinc-700">
                  Unido{" "}
                  {new Date(member.joinedAt).toLocaleDateString("es-AR", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>

              {member.role !== "owner" && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={removingId === member.id}
                  onClick={() => handleRemove(member.id)}
                  className="font-mono text-xs text-zinc-500 hover:text-red-400 hover:bg-red-500/5 transition-colors duration-200 shrink-0"
                >
                  {removingId === member.id ? "Removiendo..." : "Remover"}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
