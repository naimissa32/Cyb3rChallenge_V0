import { Metadata } from "next"
import { ChallengeDetail } from "@/components/challenge/challenge-detail"

export const metadata: Metadata = {
  title: "Challenge Details - Cyb3rChallenge",
  description: "View and edit your cybersecurity challenge",
}

interface ChallengeDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function ChallengeDetailPage({ params }: ChallengeDetailPageProps) {
  const { id } = await params

  return (
    <div className="min-h-screen bg-background">
      <ChallengeDetail challengeId={id} />
    </div>
  )
}
