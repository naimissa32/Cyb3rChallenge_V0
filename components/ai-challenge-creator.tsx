"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ArrowRight, Wand2, Sparkles } from "lucide-react"

export function AIChallengeCreator() {
  const [input, setInput] = useState("")
  const [isFocused, setIsFocused] = useState(false)
  const router = useRouter()

  const handleCreateChallenge = () => {
    if (input.trim()) {
      router.push(`/create-challenge?prompt=${encodeURIComponent(input)}`)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleCreateChallenge()
    }
  }

  return (
    <div className="mt-16 w-full max-w-3xl mx-auto px-4">
      {/* Container with refined styling */}
      <div className="relative">
        {/* Subtle glow effect - appears on focus */}
        <div 
          className={`absolute -inset-1 bg-gradient-to-r from-green-500/5 via-transparent to-green-500/5 rounded-3xl blur-2xl transition-opacity duration-700 ${
            isFocused ? 'opacity-100' : 'opacity-0'
          }`} 
        />

        {/* Main card with increased vertical presence */}
        <div className={`relative bg-secondary/30 backdrop-blur-md border border-border/40 rounded-3xl p-1 shadow-lg transition-all duration-500 ${
          isFocused ? 'shadow-2xl border-border/60' : ''
        }`}>
          {/* Inner content with generous spacing */}
          <div className="bg-background/40 rounded-2xl p-8 sm:p-10">
            {/* Input and Button wrapper - vertical on mobile, horizontal on desktop */}
            <div className="flex flex-col gap-6 sm:gap-4 sm:flex-row sm:items-end">
              {/* Input container - now the protagonist */}
              <div className="flex-1">
                <div className="relative flex items-center h-full">
                  {/* Icons inside input */}
                  <div className="absolute left-5 flex gap-2 pointer-events-none">
                    <Wand2 className={`h-5 w-5 transition-all duration-500 ${
                      isFocused ? 'text-green-500/80' : 'text-green-500/40'
                    }`} />
                    <Sparkles className={`h-5 w-5 transition-all duration-500 ${
                      isFocused ? 'text-green-500/60' : 'text-green-500/30'
                    }`} />
                  </div>

                  {/* Input field - generously sized */}
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    placeholder="Design a phishing simulation for my security awareness program"
                    className="w-full bg-transparent border-0 rounded-xl pl-16 pr-5 py-4 text-foreground placeholder-muted-foreground/60 focus:outline-none text-base transition-all duration-300 placeholder:text-sm"
                  />
                </div>
              </div>

              {/* Button - refined and subtle */}
              <Button
                onClick={handleCreateChallenge}
                disabled={!input.trim()}
                size="lg"
                className="px-6 py-3 h-auto bg-green-600/90 hover:bg-green-600 text-white/95 font-medium text-sm rounded-xl transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-lg"
              >
                Generate
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>

            {/* Refined microcopy - integrated, not defensive */}
            <div className="flex flex-col sm:flex-row gap-6 mt-8 text-xs text-muted-foreground/70">
              <div className="flex items-start gap-3">
                <span className="text-green-500/70 mt-0.5">→</span>
                <span>Ejecuta al instante. Sin configuración.</span>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-green-500/70 mt-0.5">→</span>
                <span>Impulsado por inteligencia en tiempo real.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Breathing cursor animation hint */}
      <style>{`
        @keyframes breathe {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        
        input:focus-visible {
          animation: none;
        }
      `}</style>
    </div>
  )
}
