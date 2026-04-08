"use client"

import { cn } from "@/lib/utils"
import type { NewsCategory } from "@/types/news"

const CATEGORIES: NewsCategory[] = [
  "All",
  "Ransomware",
  "Phishing",
  "Cloud",
  "APT",
  "Zero-Day",
  "Data Breach",
  "Malware",
]

interface NewsCategoryFilterProps {
  selected: NewsCategory
  onChange: (category: NewsCategory) => void
}

export function NewsCategoryFilter({ selected, onChange }: NewsCategoryFilterProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
      {CATEGORIES.map((category) => {
        const isActive = selected === category
        return (
          <button
            key={category}
            type="button"
            onClick={() => onChange(category)}
            className={cn(
              "flex-shrink-0 px-3 py-1 text-xs font-mono rounded-full border transition-all duration-200",
              isActive
                ? "border-green-500 text-green-500 bg-green-500/8"
                : "border-border text-muted-foreground hover:border-green-500/50 hover:text-foreground"
            )}
          >
            {category}
          </button>
        )
      })}
    </div>
  )
}
