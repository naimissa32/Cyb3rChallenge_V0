"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ArrowRight } from "lucide-react"

const PLACEHOLDER_EXAMPLES = [
  "Create an AWS IAM privilege escalation challenge",
  "Simulate a phishing attack for HR",
  "Train my team on OAuth token abuse",
  "Build a Kubernetes misconfiguration scenario",
]

export function AIChallengeCreator() {
  const [input, setInput] = useState("")
  const [isFocused, setIsFocused] = useState(false)
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [displayedPlaceholder, setDisplayedPlaceholder] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)
  const router = useRouter()

  // Rotating placeholder with typewriter effect
  useEffect(() => {
    let timeout: NodeJS.Timeout
    const currentExample = PLACEHOLDER_EXAMPLES[placeholderIndex]

    if (isDeleting) {
      if (displayedPlaceholder.length > 0) {
        timeout = setTimeout(() => {
          setDisplayedPlaceholder(displayedPlaceholder.slice(0, -1))
        }, 30)
      } else {
        setIsDeleting(false)
        setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDER_EXAMPLES.length)
      }
    } else {
      if (displayedPlaceholder.length < currentExample.length) {
        timeout = setTimeout(() => {
          setDisplayedPlaceholder(currentExample.slice(0, displayedPlaceholder.length + 1))
        }, 40)
      } else {
        timeout = setTimeout(() => {
          setIsDeleting(true)
        }, 3500)
      }
    }

    return () => clearTimeout(timeout)
  }, [displayedPlaceholder, isDeleting, placeholderIndex])

  const handleLaunchChallenge = () => {
    if (input.trim()) {
      router.push(`/create-challenge?prompt=${encodeURIComponent(input)}`)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleLaunchChallenge()
    }
  }

  return (
    <div className="w-full max-w-3xl mx-auto px-4">
      <div className="relative">
        {/* Glow effect on focus - suave */}
        <div 
          className={`absolute -inset-1 bg-gradient-to-r from-green-500/8 via-transparent to-green-500/8 rounded-2xl blur-2xl transition-all duration-500 ${
            isFocused ? 'opacity-100' : 'opacity-0'
          }`} 
        />

        {/* Main input card - suave y relajante para descansar la vista */}
        <div className={`relative bg-secondary/15 backdrop-blur-sm border border-border/30 rounded-2xl p-2 shadow-lg transition-all duration-400 ${
          isFocused ? 'shadow-xl border-green-500/25' : ''
        }`}>
          <div className="bg-background/30 rounded-lg p-8">
            {/* Input and Button wrapper */}
            <div className="flex flex-col gap-4 sm:gap-0 sm:flex-row sm:items-center">
              {/* Input container - texto más visible */}
              <div className="flex-1 sm:pr-4">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  placeholder={displayedPlaceholder}
                  className="w-full bg-transparent border-0 px-0 py-4 text-white font-medium placeholder-white/60 focus:outline-none text-base transition-all duration-300"
                />
              </div>

              {/* CTA Button - Aislado completamente de opacidad del contenedor */}
              <div className="relative z-10">
                <button
                  onClick={handleLaunchChallenge}
                  disabled={!input.trim()}
                  className="px-8 py-4 bg-green-600 hover:bg-green-500 font-black text-base rounded-lg transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed hover:shadow-xl hover:shadow-green-500/40 active:scale-95 whitespace-nowrap shadow-lg shadow-green-600/20 flex items-center justify-center"
                  style={{
                    color: 'rgb(255, 255, 255)',
                    opacity: input.trim() ? '1' : '0.3'
                  }}
                >
                  Generate Challenge
                  <ArrowRight className="ml-2 h-5 w-5" style={{ color: 'rgb(255, 255, 255)' }} />
                </button>
              </div>
            </div>

            {/* Trust signals */}
            <div className="mt-5 flex flex-col sm:flex-row gap-4 text-xs text-muted-foreground/70">
              <div className="flex items-center gap-2">
                <span>⚡</span>
                <span>Real vulnerabilities ingested daily</span>
              </div>
              <div className="flex items-center gap-2">
                <span>🔐</span>
                <span>No infrastructure required</span>
              </div>
              <div className="flex items-center gap-2">
                <span>🧠</span>
                <span>AI-powered threat intelligence</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
