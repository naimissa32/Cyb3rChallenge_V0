"use client"

import { useEffect, useRef, useState } from "react"

const stats = [
  { value: "50K+", label: "Teams Ready Faster" },
  { value: "10K+", label: "Vulnerabilities Covered" },
  { value: "1M+", label: "Challenges Created Daily" },
  { value: "98%", label: "Organizations Trust Us" },
]

export function StatsSection() {
  const [isVisible, setIsVisible] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
        }
      },
      { threshold: 0.2 }
    )

    if (sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    return () => {
      if (sectionRef.current) {
        observer.unobserve(sectionRef.current)
      }
    }
  }, [])

  return (
    <section 
      ref={sectionRef}
      className={`border-y border-border/40 bg-card/30 transition-all duration-700 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 sm:py-20">
        <div className="grid grid-cols-2 gap-12 lg:grid-cols-4 lg:gap-16">
          {stats.map((stat, index) => (
            <div key={index} className="text-center lg:text-center space-y-2">
              <p className="font-mono font-bold tracking-tight text-5xl">{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
