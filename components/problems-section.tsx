"use client"

import { AlertTriangle, Clock, TrendingDown, Users, ShieldOff } from "lucide-react"

const problems = [
  {
    icon: TrendingDown,
    title: "4.8M profesionales de seguridad faltan globalmente",
    description: "El déficit de talento en ciberseguridad sigue creciendo. Los equipos existentes están sobrecargados y no dan abasto con la demanda.",
  },
  {
    icon: ShieldOff,
    title: "El training tradicional no funciona",
    description: "El 70% de los empleados sigue con comportamientos riesgosos después del entrenamiento. Los quizzes genéricos y las presentaciones no generan retención real.",
  },
  {
    icon: Clock,
    title: "Los tabletop exercises no escalan",
    description: "Funcionan cuando se hacen bien, pero requieren un facilitador experto, horas de coordinación y un costo prohibitivo para la mayoría de los equipos.",
  },
  {
    icon: Users,
    title: "Equipos desconectados del contexto real",
    description: "Los ejercicios abstractos no simulan la urgencia, el contexto operativo ni la presión de tomar decisiones durante un incidente real.",
  },
  {
    icon: AlertTriangle,
    title: "Los atacantes practican todos los días",
    description: "Mientras tu equipo revisa slides desactualizadas, los adversarios perfeccionan sus técnicas con escenarios reales. La brecha crece con cada semana.",
  },
]

export function ProblemsSection() {
  return (
    <section id="problems" className="py-24 sm:py-32 border-y border-border/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl lg:text-center mb-16">
          <h2 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl text-balance mb-4">
            El problema: tu equipo de seguridad está quedando atrás
          </h2>
          <p className="text-lg text-muted-foreground">
            Las amenazas evolucionan constantemente, pero los métodos de entrenamiento tradicionales dejan a los equipos sin preparación para incidentes reales.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 mt-16">
          {problems.map((problem, index) => (
            <div
              key={index}
              className="relative rounded-lg border border-border/60 bg-card/50 p-6 transition-all hover:border-border hover:bg-card"
            >
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
                <problem.icon className="h-6 w-6 text-destructive" />
              </div>
              <h3 className="font-mono text-lg font-semibold mb-2">{problem.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{problem.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <p className="text-lg font-semibold text-foreground">
            Mientras tanto, los atacantes entrenan todos los días.
          </p>
          <p className="mt-2 text-muted-foreground">
            Tu equipo necesita un entrenamiento que iguale su ritmo e intensidad.
          </p>
        </div>
      </div>
    </section>
  )
}
