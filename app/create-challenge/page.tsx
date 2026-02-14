import { Metadata } from "next"
import { ChallengeCreator } from "@/components/challenge/challenge-creator"

export const metadata: Metadata = {
  title: "Create Challenge - Cyb3rChallenge",
  description: "Create a personalized cybersecurity challenge with AI assistance",
}

export default function CreateChallengePage() {
  return (
    <div className="min-h-screen bg-background">
      <ChallengeCreator />
    </div>
  )
}
