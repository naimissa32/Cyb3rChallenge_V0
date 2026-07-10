import type { Metadata } from "next"

import { NewsChallengeCreator } from "@/components/challenge/news-challenge-creator"
import { Navbar } from "@/components/navbar"

export const metadata: Metadata = {
  title: "Create Challenge - Cyb3rChallenge",
  description: "Generate a cybersecurity challenge from this week's threat intelligence",
}

interface CreateChallengePageProps {
  searchParams: Promise<{ topic?: string }>
}

export default async function CreateChallengePage({ searchParams }: CreateChallengePageProps) {
  const { topic } = await searchParams

  return (
    <div className="min-h-screen bg-background pt-16">
      <Navbar />
      <NewsChallengeCreator initialTopic={topic} />
    </div>
  )
}
