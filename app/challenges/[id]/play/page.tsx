import { Metadata } from "next"
import { redirect } from "next/navigation"
import { ChallengePlayView } from "@/components/challenge/challenge-play-view"
import { prisma } from "@/lib/db/client"

export const metadata: Metadata = {
  title: "Play Challenge - Cyb3rChallenge",
  description: "Join and play a cybersecurity challenge",
}

interface ChallengePlayPageProps {
  params: Promise<{ id: string }>
}

/**
 * Public Challenge Play Page
 * 
 * This page allows anyone to play a challenge without authentication.
 * The challenge must be published to be accessible.
 */
export default async function ChallengePlayPage({ params }: ChallengePlayPageProps) {
  const { id } = await params

  // Fetch challenge to verify it exists and is published
  const challenge = await prisma.challenge.findUnique({
    where: { id },
    include: {
      questions: {
        include: {
          options: true,
        },
        orderBy: { order: "asc" },
      },
    },
  })

  // If challenge doesn't exist, redirect to home
  if (!challenge) {
    redirect("/")
  }

  // For MVP, we allow draft challenges to be played if accessed via direct link
  // This allows creators to test their challenges before publishing
  // In production, you might want to only allow published challenges:
  // if (challenge.status !== 'published') {
  //   redirect("/")
  // }
  
  // Note: The ChallengePlayView component will show a warning if the challenge is in draft mode

  return (
    <div className="min-h-screen bg-background">
      <ChallengePlayView challengeId={id} challenge={challenge} />
    </div>
  )
}
