import { Metadata } from "next"
import { ResultsView } from "@/components/game/results-view"

export const metadata: Metadata = {
  title: "Game Results - Cyb3rChallenge",
  description: "View final results and leaderboard",
}

interface ResultsPageProps {
  params: Promise<{ sessionId: string }>
}

export default async function ResultsPage({ params }: ResultsPageProps) {
  const { sessionId } = await params

  return (
    <div className="min-h-screen bg-background">
      <ResultsView sessionId={sessionId} />
    </div>
  )
}
