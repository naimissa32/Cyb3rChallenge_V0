"use client"

import { Users } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { TeamWithMembers } from "@/types/team"

interface Props {
  team: TeamWithMembers
  onInvite: () => void
}

export function TeamHeader({ team, onInvite }: Props): React.ReactElement {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-mono text-xl text-zinc-100 tracking-tight">
            {team.name}
          </h1>
          <p className="font-mono text-sm text-zinc-500">@{team.slug}</p>
          {team.description && (
            <p className="font-sans text-sm text-zinc-400 mt-1 max-w-lg">
              {team.description}
            </p>
          )}
        </div>

        <Button
          onClick={onInvite}
          className="bg-green-500 hover:bg-green-400 text-black font-mono font-semibold text-sm transition-colors duration-200 shrink-0"
        >
          <Users className="w-4 h-4 mr-2" />
          Invitar miembro
        </Button>
      </div>

      <div className="flex gap-6 border-t border-white/5 pt-5">
        <div className="flex flex-col gap-0.5">
          <span className="font-mono text-xl text-zinc-100">{team.memberCount}</span>
          <span className="font-sans text-xs text-zinc-500">
            {team.memberCount === 1 ? "miembro" : "miembros"}
          </span>
        </div>
        <div className="w-px bg-white/5" />
        <div className="flex flex-col gap-0.5">
          <span className="font-mono text-xl text-zinc-100">
            {new Date(team.createdAt).toLocaleDateString("es-AR", {
              month: "short",
              year: "numeric",
            })}
          </span>
          <span className="font-sans text-xs text-zinc-500">fecha de creacion</span>
        </div>
      </div>
    </div>
  )
}
