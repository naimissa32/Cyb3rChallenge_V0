import { Metadata } from "next"
import { GameplayView } from "@/components/game/gameplay-view"

export const metadata: Metadata = {
  title: "Playing Challenge - Cyb3rChallenge",
  description: "Active gameplay experience - War Room simulation",
}

interface GameplayPageProps {
  params: Promise<{ sessionId: string }>
}

export default async function GameplayPage({ params }: GameplayPageProps) {
  const { sessionId } = await params

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      <GameplayView sessionId={sessionId} />
    </div>
  )
}
