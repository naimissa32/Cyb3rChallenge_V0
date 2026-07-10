import { Metadata } from "next"
import { GameLobby } from "@/components/game/game-lobby"

export const metadata: Metadata = {
  title: "Game Lobby - Cyb3rChallenge",
  description: "Waiting room for players before the challenge starts",
}

interface GameLobbyPageProps {
  params: Promise<{ sessionId: string }>
}

export default async function GameLobbyPage({ params }: GameLobbyPageProps) {
  const { sessionId } = await params

  return (
    <div className="min-h-screen bg-background">
      <GameLobby sessionId={sessionId} />
    </div>
  )
}
