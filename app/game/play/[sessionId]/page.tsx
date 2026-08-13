"use client"

import type React from "react"
import { useParams } from "next/navigation"
import { GameplayView } from "@/components/game/gameplay-view"

export default function Page(): React.ReactElement {
  const params = useParams()
  const sessionId = params.sessionId as string

  return <GameplayView sessionId={sessionId} />
}
