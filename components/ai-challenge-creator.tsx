"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ArrowRight, Wand2, Sparkles } from "lucide-react"

export function AIChallengeCreator() {
  const [input, setInput] = useState("")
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
    <div className="mt-10 w-full max-w-2xl mx-auto px-4">
      {/* Container with subtle glow on hover */}
      <div className="relative">
        {/* Glow effect background - only visible on hover */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-green-500/10 via-transparent to-green-500/10 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        {/* Main card */}
        <div className="relative bg-secondary/50 backdrop-blur-md border border-border/40 rounded-2xl p-1 shadow-lg hover:shadow-2xl hover:border-border/60 transition-all duration-300">
          {/* Inner content with proper spacing */}
          <div className="bg-background/50 rounded-xl p-5 sm:p-6">
            {/* Input and Button wrapper */}
            <div className="flex flex-col sm:flex-row gap-0 sm:gap-3 items-stretch sm:items-center">
              {/* Input container with icons */}
              <div className="relative flex-1 flex items-center">
                {/* Icons inside input */}
                <div className="absolute left-4 flex gap-2 pointer-events-none">
                  <Wand2 className="h-4 w-4 text-green-500/60" />
                  <Sparkles className="h-4 w-4 text-green-500/50" />
                </div>

                {/* Input field */}
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Create an AWS IAM privilege escalation challenge..."
                  className="w-full bg-transparent border-0 rounded-lg pl-16 pr-4 py-3 text-foreground placeholder-muted-foreground/70 focus:outline-none text-sm sm:text-base transition-colors duration-200"
                />
              </div>

              {/* Button */}
              <Button
                onClick={handleCreateChallenge}
                disabled={!input.trim()}
                size="lg"
                className="w-full sm:w-auto bg-gradient-to-r from-[#4CAF50] to-[#45a049] hover:from-[#45a049] hover:to-[#3d8b40] text-white font-semibold rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Create Challenge
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>

            {/* Helper text */}
            <div className="flex flex-col sm:flex-row gap-4 mt-4 text-xs text-muted-foreground/70 justify-center sm:justify-start">
              <div className="flex items-center gap-1 justify-center sm:justify-start">
                <span>✓</span>
                <span>No infrastructure needed</span>
              </div>
              <div className="flex items-center gap-1 justify-center sm:justify-start">
                <span>🔒</span>
                <span>Your data is safe</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
