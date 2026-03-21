"use client"

import { useEffect, useRef, useState } from "react"
import type { GameScreen } from "@/types/simulation"

const AUDIO_SRC = "/audio/challenge-theme.mp3"
const TARGET_VOLUME = 0.35  // comfortable background level
const FADE_STEP = 0.04       // volume delta per tick
const FADE_INTERVAL_MS = 80  // ~12 ticks/sec

export function useGameAudio(screen: GameScreen): {
  isMuted: boolean
  toggleMute: () => void
} {
  const audioRef    = useRef<HTMLAudioElement | null>(null)
  const fadeRef     = useRef<ReturnType<typeof setInterval> | null>(null)
  const isMutedRef  = useRef(false)
  const [isMuted, setIsMuted] = useState(false)

  // Create audio element once on mount
  useEffect(() => {
    const audio = new Audio(AUDIO_SRC)
    audio.loop = true
    audio.volume = 0
    audioRef.current = audio

    return () => {
      audio.pause()
      audio.src = ""
    }
  }, [])

  // Keep ref in sync with state (avoids stale closure in setInterval)
  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  // React to game screen changes
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    // Clear any in-progress fade
    if (fadeRef.current) {
      clearInterval(fadeRef.current)
      fadeRef.current = null
    }

    if (screen === "playing") {
      audio.currentTime = 0
      audio.play().catch(() => {
        // Autoplay blocked — browser requires user interaction first.
        // The click on "Begin Incident" already counts, so this should
        // rarely fire in practice.
      })

      // Fade in to target volume (respecting mute state)
      fadeRef.current = setInterval(() => {
        const target = isMutedRef.current ? 0 : TARGET_VOLUME
        if (Math.abs(audio.volume - target) <= FADE_STEP) {
          audio.volume = target
          clearInterval(fadeRef.current!)
          fadeRef.current = null
        } else {
          audio.volume = audio.volume < target
            ? Math.min(audio.volume + FADE_STEP, target)
            : Math.max(audio.volume - FADE_STEP, target)
        }
      }, FADE_INTERVAL_MS)
    } else {
      // Fade out and pause (brief / debrief)
      fadeRef.current = setInterval(() => {
        if (audio.volume > FADE_STEP) {
          audio.volume = Math.max(audio.volume - FADE_STEP, 0)
        } else {
          audio.volume = 0
          audio.pause()
          clearInterval(fadeRef.current!)
          fadeRef.current = null
        }
      }, FADE_INTERVAL_MS)
    }

    return () => {
      if (fadeRef.current) {
        clearInterval(fadeRef.current)
        fadeRef.current = null
      }
    }
  }, [screen])

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev
      isMutedRef.current = next
      if (audioRef.current) {
        // Instant mute/unmute — no fade to avoid confusion
        audioRef.current.volume = next ? 0 : (screen === "playing" ? TARGET_VOLUME : 0)
      }
      return next
    })
  }

  return { isMuted, toggleMute }
}
