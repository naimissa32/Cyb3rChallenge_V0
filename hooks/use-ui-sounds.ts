"use client"

import { useEffect, useRef } from "react"
import { Howl } from "howler"

// ─── Sound definitions ────────────────────────────────────────────────────────
// Files expected in public/audio/ui/
// Source: Kenney "Interface Sounds" pack (CC0) — kenney.nl/assets/interface-sounds

const SOUNDS = {
  // Action panel: click on available/recommended action → shows terminal hint
  click:    "/audio/ui/click.mp3",
  // Action panel: click on locked action
  locked:   "/audio/ui/locked.mp3",
  // Terminal: each keystroke while typing
  keystroke: "/audio/ui/keystroke.mp3",
  // Terminal: Enter key to execute a command
  execute:  "/audio/ui/execute.mp3",
  // Terminal: command executed successfully (action resolved)
  success:  "/audio/ui/success.mp3",
} as const

export type UISoundId = keyof typeof SOUNDS

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useUISounds(): { play: (id: UISoundId) => void } {
  const poolRef = useRef<Partial<Record<UISoundId, Howl>>>({})

  useEffect(() => {
    const pool: Partial<Record<UISoundId, Howl>> = {}

    for (const [id, src] of Object.entries(SOUNDS) as [UISoundId, string][]) {
      pool[id] = new Howl({
        src: [src],
        volume: 0.4,
        preload: true,
        // Silently ignore missing files — user adds them when ready
        onloaderror: () => {},
      })
    }

    poolRef.current = pool

    return () => {
      for (const sound of Object.values(pool)) {
        sound?.unload()
      }
    }
  }, [])

  function play(id: UISoundId): void {
    poolRef.current[id]?.play()
  }

  return { play }
}
