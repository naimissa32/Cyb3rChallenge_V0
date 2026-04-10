"use client"

import type React from "react"

import { BookOpen, Zap, Shield, Globe, BarChart3, Sparkles, Clock, FileSearch } from "lucide-react"
import { useEffect, useRef, useState } from "react"

const features = [
  {
    icon: BookOpen,
    title: "Catálogo de challenges curados",
    description: "Accedé a simulaciones de Incident Response basadas en amenazas reales: ransomware, phishing, supply chain attacks y más.",
  },
  {
    icon: Zap,
    title: "Simulación de IR paso a paso",
    description: "Viví un incidente completo: desde la alerta inicial hasta la contención y el reporte final, con un Security Lead virtual que te guía.",
  },
  {
    icon: Shield,
    title: "Dos moods: Chill y War Room",
    description: "Elegí tu modo de entrenamiento. Chill Mode para aprender sin presión, War Room Mode para simular la urgencia real de una operación crítica.",
  },
  {
    icon: BarChart3,
    title: "Debrief con Skill Profile",
    description: "Al terminar cada simulación, recibís tu score detallado y tu Skill Profile actualizado en 5 dimensiones de seguridad.",
  },
  {
    icon: Globe,
    title: "Feed de noticias de seguridad",
    description: "Mantente al día con las últimas amenazas, CVEs y vulnerabilidades críticas con nuestro feed curado en tiempo real.",
  },
  {
    icon: FileSearch,
    title: "Decision Timeline detallada",
    description: "Revisá cada decisión que tomaste durante la simulación, con el impacto real que tuvo y qué hubieras podido hacer diferente.",
  },
  {
    icon: Sparkles,
    title: "Generación con IA (Plan Pro)",
    description: "Creá challenges personalizados para tu equipo en segundos usando IA, basados en el contexto específico de tu organización.",
  },
  {
    icon: Clock,
    title: "Progreso y rachas de práctica",
    description: "Construí el hábito de entrenar con rachas diarias, logros y seguimiento de progreso a lo largo del tiempo.",
  },
]

export function FeaturesSection() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [isPaused, setIsPaused] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [startX, setStartX] = useState(0)
  const [scrollLeft, setScrollLeft] = useState(0)

  useEffect(() => {
    const scrollContainer = scrollRef.current
    if (!scrollContainer) return

    let animationId: number
    let scrollPosition = scrollContainer.scrollLeft

    const animate = () => {
      if (!isPaused && !isDragging && scrollContainer) {
        scrollPosition += 0.5
        if (scrollPosition >= scrollContainer.scrollWidth / 2) {
          scrollPosition = 0
        }
        scrollContainer.scrollLeft = scrollPosition
      } else if (scrollContainer) {
        scrollPosition = scrollContainer.scrollLeft
      }
      animationId = requestAnimationFrame(animate)
    }

    animationId = requestAnimationFrame(animate)

    return () => cancelAnimationFrame(animationId)
  }, [isPaused, isDragging])

  const handleMouseDown = (e: React.MouseEvent) => {
    const scrollContainer = scrollRef.current
    if (!scrollContainer) return
    setIsDragging(true)
    setStartX(e.pageX - scrollContainer.offsetLeft)
    setScrollLeft(scrollContainer.scrollLeft)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    e.preventDefault()
    const scrollContainer = scrollRef.current
    if (!scrollContainer) return
    const x = e.pageX - scrollContainer.offsetLeft
    const walk = (x - startX) * 2
    scrollContainer.scrollLeft = scrollLeft - walk
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleMouseLeave = () => {
    setIsDragging(false)
    setIsPaused(false)
  }

  const duplicatedFeatures = [...features, ...features]

  return (
    <section id="features" className="py-24 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl lg:text-center">
          <div className="flex items-center justify-center gap-2 text-sm text-accent">
            <Sparkles className="h-4 w-4" />
            <span className="font-mono uppercase tracking-wider">Lo que incluye</span>
          </div>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tight sm:text-4xl text-balance">
            Todo lo que necesitás para entrenar a tu equipo de seguridad
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Cyb3rChallenge combina simulaciones realistas, feedback inteligente y gamificación para que el entrenamiento en ciberseguridad funcione de verdad.
          </p>
        </div>

        <div className="mt-16 relative">
          <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />

          <div
            ref={scrollRef}
            className={`flex gap-6 overflow-x-auto scrollbar-hide select-none ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={handleMouseLeave}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
          >
            {duplicatedFeatures.map((feature, index) => (
              <div
                key={index}
                className="group relative flex-shrink-0 w-[320px] rounded-2xl border border-border/60 bg-card/50 p-8 transition-all hover:border-border hover:bg-card"
              >
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-secondary">
                  <feature.icon className="h-6 w-6 text-foreground" />
                </div>
                <h3 className="font-mono text-lg font-semibold">{feature.title}</h3>
                <p className="mt-2 text-muted-foreground text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
