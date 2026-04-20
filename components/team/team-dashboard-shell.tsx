"use client"

import { useState, useEffect } from "react"

import { TeamCreationWizard } from "@/components/team/team-creation-wizard"
import { TeamHeader } from "@/components/team/team-header"
import { MemberList } from "@/components/team/member-list"
import { InviteDialog } from "@/components/team/invite-dialog"
import type { TeamWithMembers } from "@/types/team"

export function TeamDashboardShell(): React.ReactElement {
  const [team, setTeam] = useState<TeamWithMembers | null | undefined>(undefined)
  const [isInviteOpen, setIsInviteOpen] = useState(false)

  useEffect(() => {
    fetch("/api/team")
      .then((r) => r.json())
      .then((json: { success: boolean; data?: TeamWithMembers }) => {
        if (json.success && json.data) {
          setTeam(json.data)
        } else {
          setTeam(null)
        }
      })
      .catch(() => setTeam(null))
  }, [])

  if (team === undefined) {
    return (
      <div className="min-h-screen bg-[#060608] flex items-center justify-center">
        <p className="font-mono text-sm text-zinc-600">Cargando...</p>
      </div>
    )
  }

  if (team === null) {
    return (
      <div className="min-h-screen bg-[#060608]">
        <div className="max-w-2xl mx-auto px-6 py-16">
          <TeamCreationWizard onCreated={(newTeam) => setTeam(newTeam)} />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#060608]">
      <div className="max-w-4xl mx-auto px-6 py-12 flex flex-col gap-10">
        <TeamHeader team={team} onInvite={() => setIsInviteOpen(true)} />
        <MemberList
          team={team}
          onMemberRemoved={(id) =>
            setTeam((t) =>
              t ? { ...t, members: t.members.filter((m) => m.id !== id) } : t
            )
          }
        />
        <InviteDialog
          teamId={team.id}
          isOpen={isInviteOpen}
          onClose={() => setIsInviteOpen(false)}
        />
      </div>
    </div>
  )
}
