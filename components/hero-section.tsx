"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

export function HeroSection() {
  const [displayedText1, setDisplayedText1] = useState("")
  const [displayedText2, setDisplayedText2] = useState("")
  const [isTypingDone, setIsTypingDone] = useState(false)

  const text1 = "Entrenate antes."
  const text2 = "Las amenazas llegan."

  useEffect(() => {
    let currentIndex = 0
    const fullText = text1 + "|" + text2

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

  return (
    <section className="relative overflow-hidden pt-16 pb-20 sm:pt-32 sm:pb-24 lg:pt-40 lg:pb-32">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#2a2a2a_1px,transparent_1px),linear-gradient(to_bottom,#2a2a2a_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-25 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)]" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="font-mono text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-balance mb-6 leading-tight">
            <span className="text-green-500">Cyb3rChallenge</span>
          </h2>

          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-green-500/25 bg-green-500/8 px-3 py-1 text-xs text-green-500/70 backdrop-blur-sm">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-pulse rounded-full bg-green-500 opacity-50" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green-500/70" />
            </span>
            Public beta
          </div>

          <h1 className="font-mono text-2xl font-bold tracking-tight sm:text-4xl lg:text-5xl relative leading-relaxed">
            <span className="invisible" aria-hidden="true">
              <span className="text-balance">Entrenate antes. Las amenazas llegan.</span>
            </span>

            <span className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-balance bg-gradient-to-r from-white via-white to-green-500/80 bg-clip-text text-transparent">
                {displayedText1}
                {displayedText2 === "" && (
                  <span
                    className="inline-block w-[2px] h-[0.85em] bg-green-500/70 ml-0.5"
                    style={{ animation: "none" }}
                  />
                )}
              </span>
              <span className="text-balance text-white">
                {displayedText2}
                {displayedText2 !== "" && (
                  <span
                    className="inline-block w-[2px] h-[0.85em] bg-green-500/60 ml-0.5"
                    style={{ opacity: isTypingDone ? 0.4 : 0.6 }}
                  />
                )}
              </span>
            </span>
          </h1>

          <p className="mx-auto mt-8 mb-10 max-w-2xl text-base text-white/80 sm:text-lg leading-loose font-semibold py-2">
            Challenges de ciberseguridad generados por IA. Amenazas reales. Entrenamiento real.
          </p>

          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-500 px-6 py-3 text-sm font-semibold text-black transition-colors duration-200 hover:bg-green-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 focus-visible:ring-offset-black w-full sm:w-auto"
            >
              Empezar gratis
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/simulation/library"
              className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-transparent px-6 py-3 text-sm font-semibold text-white/80 transition-colors duration-200 hover:border-white/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-black w-full sm:w-auto"
            >
              Explorar catálogo
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
