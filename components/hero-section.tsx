"use client"

import { useEffect, useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { AIChallengeCreator } from "@/components/ai-challenge-creator"
import {
  ArrowRight,
  GitBranch,
  CheckCircle2,
  Zap,
  TrendingUp,
  Users,
  Eye,
  Globe,
  Clock,
  Activity,
  Database,
  Cpu,
  HardDrive,
} from "lucide-react"

export function HeroSection() {
  const [displayedText1, setDisplayedText1] = useState("")
  const [displayedText2, setDisplayedText2] = useState("")
  const [isTypingDone, setIsTypingDone] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  
  const text1 = "Train before."
  const text2 = "Threats arrive."



  useEffect(() => {
    let currentIndex = 0
    const fullText = text1 + "|" + text2 // Use | as separator

    const typeInterval = setInterval(() => {
      if (currentIndex <= fullText.length) {
        const currentChar = fullText.substring(0, currentIndex)
        const parts = currentChar.split("|")
        setDisplayedText1(parts[0] || "")
        setDisplayedText2(parts[1] || "")
        currentIndex++
      } else {
        clearInterval(typeInterval)
        setIsTypingDone(true)
      }
    }, 80)

    return () => clearInterval(typeInterval)
  }, [])



  useEffect(() => {
    // Canvas animations disabled to avoid user distraction
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio
      canvas.height = canvas.offsetHeight * window.devicePixelRatio
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio)
    }
    resizeCanvas()
    window.addEventListener("resize", resizeCanvas)
    
    // Animation disabled - returning early
    return () => {
      window.removeEventListener("resize", resizeCanvas)
    }
  }, [])

  // Code animation loop disabled
  useEffect(() => {
    return
  }, [codeLines.length])

  // Original animation code removed to avoid user distraction
  /*
  useEffect(() => {
    // All canvas animation code has been disabled
  }, [])
  */



  return (
    <section className="relative overflow-hidden pt-16 pb-20 sm:pt-32 sm:pb-24 lg:pt-40 lg:pb-32">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1a1a1a_1px,transparent_1px),linear-gradient(to_bottom,#1a1a1a_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-15 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)]" />

      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none opacity-40 [mask-image:radial-gradient(ellipse_80%_60%_at_50%_20%,#000_40%,transparent_100%)]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          {/* Cyb3rChallenge - Intensidad 100% (más fuerte - verde principal) */}
          <h2 className="font-mono text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-balance mb-6 leading-tight">
            <span className="text-green-500">
              Cyb3rChallenge
            </span>
          </h2>

          {/* Public beta - Intensidad 70% */}
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-green-500/25 bg-green-500/8 px-3 py-1 text-xs text-green-500/70 backdrop-blur-sm">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-pulse rounded-full bg-green-500 opacity-50" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green-500/70" />
            </span>
            Public beta
          </div>

          {/* Train before (degradé blanco-verde) / Threats arrive (blanco) */}
          <h1 className="font-mono text-2xl font-bold tracking-tight sm:text-4xl lg:text-5xl relative leading-relaxed">
            <span className="invisible" aria-hidden="true">
              <span className="text-balance">Train before threats arrive.</span>
            </span>

            <span className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-balance bg-gradient-to-r from-white via-white to-green-500/80 bg-clip-text text-transparent">
                {displayedText1}
                {displayedText2 === "" && (
                  <span className="inline-block w-[2px] h-[0.85em] bg-green-500/70 ml-0.5" style={{animation: 'none'}} />
                )}
              </span>
              <span className="text-balance text-white">
                {displayedText2}
                {displayedText2 !== "" && (
                  <span
                    className={`inline-block w-[2px] h-[0.85em] bg-green-500/60 ml-0.5`}
                    style={{opacity: isTypingDone ? 0.4 : 0.6}}
                  />
                )}
              </span>
            </span>
          </h1>

          {/* Subheadline - con más aire y más cerca del input */}
          <p className="mx-auto mt-8 mb-6 max-w-2xl text-base text-white/80 sm:text-lg leading-loose font-semibold py-2">
            AI-powered personalized cybersecurity challenges. Real threats. Real training.
          </p>

          {/* Input - Punto focal donde descansa la mirada */}
          <div className="mb-24">
            <AIChallengeCreator />
          </div>
        </div>
      </div>
    </section>
  )
}
