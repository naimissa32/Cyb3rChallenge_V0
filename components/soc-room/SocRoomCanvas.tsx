"use client"

// MIT License — Copyright (c) 2026 Pablo De Lucca (pixel-agents-hq)
// Adapted for Cyb3rChallenge — SOC Room gameplay layer

import { useCallback, useEffect, useRef, useState, type RefObject } from "react"
import { cn } from "@/lib/utils"
import { startGameLoop } from "@/components/soc-room/office/engine/gameLoop"
import { renderFrame } from "@/components/soc-room/office/engine/renderer"
import { defaultZoom } from "@/components/soc-room/office/toolUtils"
import { SOC_SPRITE_FILTER } from "@/components/soc-room/config/soc-layout"

import type { OfficeState } from "@/components/soc-room/office/engine/officeState"
interface SocRoomCanvasProps {
  officeStateRef: RefObject<OfficeState | null>
  /** When true, officeStateRef.current is guaranteed non-null — starts the game loop */
  isReady: boolean
  controls: {
    handleAgentClick: (agentId: number) => void
  }
  className?: string
}

export function SocRoomCanvas({ officeStateRef, isReady, controls, className }: SocRoomCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [zoom, setZoom] = useState(2)
  const panX = useRef(0)
  const panY = useRef(0)

  // ─── Start game loop once canvas and officeState are ready ──────────────
  // isReady flips to true after useSocRoom's useEffect sets officeStateRef.current,
  // ensuring the game loop starts only after OfficeState is fully initialized.

  useEffect(() => {
    if (!isReady) return
    const canvas = canvasRef.current
    const officeState = officeStateRef.current
    if (!canvas || !officeState) return

    const detectedZoom = defaultZoom()
    setZoom(detectedZoom)

    const stopLoop = startGameLoop(canvas, {
      update: (dt) => {
        officeState.update(dt)
      },
      render: (ctx) => {
        const { width, height } = canvas
        renderFrame(
          ctx,
          width,
          height,
          officeState.tileMap,
          officeState.furniture,
          Array.from(officeState.characters.values()),
          detectedZoom,
          panX.current,
          panY.current,
        )
      },
    })

    // Resize canvas to fill container
    function handleResize() {
      if (!canvas) return
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
    }
    handleResize()
    window.addEventListener("resize", handleResize)

    return () => {
      stopLoop()
      window.removeEventListener("resize", handleResize)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady])

  // ─── Click handler: detect agent at pixel position ───────────────────────

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      const officeState = officeStateRef.current
      if (!canvas || !officeState) return

      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top

      // Find closest agent to click position (simple hit test)
      const TILE_SIZE = 16
      const mapW = (officeState.layout?.cols ?? 20) * TILE_SIZE * zoom
      const mapH = (officeState.layout?.rows ?? 16) * TILE_SIZE * zoom
      const offsetX = (canvas.width - mapW) / 2 + panX.current
      const offsetY = (canvas.height - mapH) / 2 + panY.current

      let closestId: number | null = null
      let closestDist = Infinity

      for (const [id, ch] of officeState.characters.entries()) {
        const screenX = offsetX + ch.x * zoom
        const screenY = offsetY + ch.y * zoom
        const dist = Math.hypot(x - screenX, y - screenY)
        if (dist < 24 * zoom && dist < closestDist) {
          closestDist = dist
          closestId = id
        }
      }

      if (closestId !== null) {
        controls.handleAgentClick(closestId)
      }
    },
    [controls, officeStateRef, zoom],
  )

  // ─── Scroll to zoom ───────────────────────────────────────────────────────

  const handleWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    setZoom((z) => Math.max(1, Math.min(4, z + (e.deltaY < 0 ? 0.5 : -0.5))))
  }, [])

  return (
    <canvas
      ref={canvasRef}
      onClick={handleCanvasClick}
      onWheel={handleWheel}
      className={cn("w-full h-full cursor-pointer block", className)}
      style={{
        imageRendering: "pixelated",
        background: "#0D0D0D",
        // CSS filter: terminal green tint applied to all sprites on the canvas
        // Must use style prop — Tailwind JIT cannot detect dynamic arbitrary values
        filter: SOC_SPRITE_FILTER,
      }}
    />
  )
}
