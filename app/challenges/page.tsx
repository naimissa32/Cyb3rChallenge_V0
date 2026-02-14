import { Metadata } from "next"
import { ChallengesLibrary } from "@/components/challenge/challenges-library"

export const metadata: Metadata = {
  title: "My Challenges - Cyb3rChallenge",
  description: "View and manage your saved cybersecurity challenges",
}

export default function ChallengesPage() {
  return (
    <div className="min-h-screen bg-background">
      <ChallengesLibrary />
    </div>
  )
}
