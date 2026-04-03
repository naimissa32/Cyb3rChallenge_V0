"use client"

import { Button } from "@/components/ui/button"

interface GenerateChallengeBarProps {
  count: number
  onGenerate: () => void
  onClear: () => void
}

export function GenerateChallengeBar({ count, onGenerate, onClear }: GenerateChallengeBarProps) {
  if (count === 0) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-green-500/20 bg-background/95 backdrop-blur-xl animate-in slide-in-from-bottom duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
          <span className="font-mono text-sm text-green-500">
            {count} amenaza{count !== 1 ? "s" : ""} seleccionada{count !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="font-mono text-xs text-muted-foreground hover:text-foreground"
          >
            Limpiar
          </Button>
          <Button
            size="sm"
            onClick={onGenerate}
            className="font-mono text-xs bg-green-500/10 hover:bg-green-500/20 border border-green-500/30 hover:border-green-500/60 text-green-400 hover:text-green-300 transition-all duration-200"
          >
            Generar Challenge →
          </Button>
        </div>
      </div>
    </div>
  )
}
