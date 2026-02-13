"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ArrowRight } from "lucide-react"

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
    <div className="mt-8 w-full max-w-3xl mx-auto">
      {/* Main container */}
      <div className="relative group">
        {/* Subtle glow effect */}
        <div className="absolute -inset-1 bg-gradient-to-r from-green-500/20 via-transparent to-green-500/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        {/* Card container */}
        <div className="relative bg-[#141414] border border-border/60 rounded-lg p-4 sm:p-6 backdrop-blur-sm shadow-lg hover:shadow-xl transition-shadow duration-300">
          {/* Input and Button wrapper */}
          <div className="flex flex-col sm:flex-row gap-3 items-end">
            {/* Input field */}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Create an AWS IAM privilege escalation challenge for my cloud security team"
              className="flex-1 bg-[#1a1a1a] border border-border/40 rounded-lg px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:border-green-500/60 focus:ring-1 focus:ring-green-500/30 transition-all duration-200 text-sm sm:text-base"
            />

            {/* Button */}
            <Button
              onClick={handleCreateChallenge}
              disabled={!input.trim()}
              className="w-full sm:w-auto whitespace-nowrap bg-gradient-to-r from-[#4CAF50] to-[#45a049] hover:from-[#45a049] hover:to-[#3d8b40] text-white font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Create Challenge
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>

          {/* Helper text */}
          <p className="mt-3 text-xs sm:text-sm text-muted-foreground text-center sm:text-left">
            AI will guide you step-by-step to build your custom security challenge.
          </p>
        </div>
      </div>
    </div>
  )
}
