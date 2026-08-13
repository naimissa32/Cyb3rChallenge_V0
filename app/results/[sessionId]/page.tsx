"use client"

import type React from "react"
import { useParams } from "next/navigation"
import { ResultsView } from "@/components/game/results-view"

export default function Page(): React.ReactElement {
  const params = useParams()
  const sessionId = params.sessionId as string

  return <ResultsView sessionId={sessionId} />
}
