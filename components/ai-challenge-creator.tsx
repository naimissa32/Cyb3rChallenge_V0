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
    <div className="w-full max-w-2xl mx-auto">
      {/* Refined container with subtle styling */}
      <div className="relative">
        {/* Very subtle glow on focus - almost imperceptible */}
        <div 
          className={`absolute -inset-0.5 bg-gradient-to-r from-green-500/8 via-transparent to-green-500/8 rounded-2xl blur-xl transition-opacity duration-500 ${
            isFocused ? 'opacity-100' : 'opacity-0'
          }`} 
        />

        {/* Main card - minimal styling, premium feel */}
        <div className={`relative bg-secondary/20 backdrop-blur-sm border border-border/30 rounded-2xl p-1.5 shadow-sm transition-all duration-500 ${
          isFocused ? 'shadow-md border-border/50' : ''
        }`}>
          {/* Inner content */}
          <div className="bg-background/30 rounded-lg p-5 sm:p-6">
            {/* Input and Button wrapper */}
            <div className="flex flex-col gap-4 sm:gap-3 sm:flex-row sm:items-center">
              {/* Input container */}
              <div className="flex-1">
                <div className="relative flex items-center">
                  {/* Icons - minimal presence */}
                  <div className="absolute left-4 flex gap-1.5 pointer-events-none">
                    <Wand2 className={`h-4 w-4 transition-all duration-300 ${
                      isFocused ? 'text-green-500/60' : 'text-green-500/30'
                    }`} />
                    <Sparkles className={`h-4 w-4 transition-all duration-300 ${
                      isFocused ? 'text-green-500/40' : 'text-green-500/15'
                    }`} />
                  </div>

                  {/* Input field - clean and spacious */}
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    placeholder="Design a phishing simulation..."
                    className="w-full bg-transparent border-0 rounded-lg pl-14 pr-4 py-3 text-foreground placeholder-muted-foreground/50 focus:outline-none text-sm transition-all duration-300"
                  />
                </div>
              </div>

              {/* Button - refined and subtle */}
              <Button
                onClick={handleCreateChallenge}
                disabled={!input.trim()}
                className="px-5 py-2.5 h-auto bg-green-600/85 hover:bg-green-600/95 text-white/95 font-medium text-sm rounded-lg transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed hover:shadow-md"
              >
                Generate
                <ArrowRight className="ml-2 h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Minimal microcopy */}
            <div className="mt-3 text-xs text-muted-foreground/60 text-center sm:text-left">
              No infrastructure • Real-time intelligence
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
