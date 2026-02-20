import { Metadata } from "next"
import { GameplayView } from "@/components/game/gameplay-view"
import { FacilitatorView } from "@/components/game/facilitator-view"
import { createClient } from "@/lib/supabase/server"
import { prisma } from "@/lib/db/client"

// Always read latest session status from DB (no cache) so finished games show "link no longer valid"
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Playing Challenge - Cyb3rChallenge",
  description: "Active gameplay experience - War Room simulation",
}

interface GameplayPageProps {
  params: Promise<{ sessionId: string }>
}

export default async function GameplayPage({ params }: GameplayPageProps) {
  const { sessionId } = await params

  // Fetch session to determine view and if game already ended
  const gameSession = await prisma.gameSession.findUnique({
    where: { id: sessionId },
    select: {
      hostId: true,
      hostParticipates: true,
      status: true,
    },
  })

  if (!gameSession) {
    const { redirect } = await import('next/navigation')
    redirect(`/`)
  }

  // If game already finished, show "link no longer valid" page instead of gameplay
  if (gameSession.status === 'finished') {
    const { redirect } = await import('next/navigation')
    redirect(`/game/ended?sessionId=${encodeURIComponent(sessionId)}`)
  }

  // Check if current user is host
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const isHost = user?.id === gameSession?.hostId
  const hostParticipates = gameSession?.hostParticipates ?? true

  // If host and not participating, show facilitator view
  if (isHost && !hostParticipates) {
    return (
      <div className="min-h-screen bg-background overflow-hidden">
        <FacilitatorView sessionId={sessionId} />
      </div>
    )
  }

  // Otherwise show normal gameplay view
  return (
    <div className="min-h-screen bg-background overflow-hidden">
      <GameplayView sessionId={sessionId} />
    </div>
  )
}
