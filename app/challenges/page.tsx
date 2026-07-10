import { Metadata } from "next"
import { ChallengesLibrary } from "@/components/challenge/challenges-library"
import { Navbar } from "@/components/navbar"

export const metadata: Metadata = {
  title: "My Challenges - Cyb3rChallenge",
  description: "View and manage your saved cybersecurity challenges",
}

export default function ChallengesPage() {
  return (
    <div className="min-h-screen bg-background pt-16">
      <Navbar />
      <ChallengesLibrary />
    </div>
  )
}
