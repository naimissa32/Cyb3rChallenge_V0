"use client"

import type React from "react"
import { useParams } from "next/navigation"
import { ChallengeDetail } from "@/components/challenge/challenge-detail"

export default function Page(): React.ReactElement {
  const params = useParams()
  const id = params.id as string

  return <ChallengeDetail challengeId={id} />
}
