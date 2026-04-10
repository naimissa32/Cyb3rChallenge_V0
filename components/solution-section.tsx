"use client"

import {
  Target,
  MessageSquare,
  Terminal,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Users
} from "lucide-react"

const solutions = [
  {
    icon: Target,
    title: "Challenges basados en CVEs reales",
    description: "Entrena con escenarios construidos sobre amenazas y vulnerabilidades reales, no ejercicios de laboratorio inventados.",
  },
  {
    icon: MessageSquare,
    title: "Narrativa interactiva con el Security Lead",
    description: "Recibí alertas y actualizaciones en tiempo real de tu líder de seguridad, igual que en un incidente de verdad.",
  },
  {
    icon: Terminal,
    title: "Sin infraestructura compleja",
    description: "No necesitás VMs, labs ni configuración previa. Empezá a practicar en segundos desde cualquier dispositivo.",
  },
  {
    icon: BookOpen,
    title: "Preguntas técnicas contextualizadas",
    description: "Respondé preguntas basadas en el escenario activo, no conceptos abstractos desconectados de la realidad operativa.",
  },
  {
    icon: AlertCircle,
    title: "War Room Mode: presión real",
    description: "Simulá la urgencia y presión de decisión de un incidente crítico sin el riesgo real. También disponible en Chill Mode para práctica relajada.",
  },
  {
    icon: CheckCircle2,
    title: "Debrief con aprendizaje justificado",
    description: "Entendé no solo qué era correcto, sino por qué — con explicaciones técnicas y tu Skill Profile actualizado en 5 dimensiones.",
  },
]

export function SolutionSection() {
  return (
    <section id="solution" className="py-24 sm:py-32 bg-card/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl lg:text-center mb-16">
          <h2 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl text-balance mb-4">
            Entrená como vas a responder en producción
          </h2>
          <p className="text-lg text-muted-foreground">
            Cyb3rChallenge prepara a tu equipo con simulaciones interactivas de Incident Response — gamificadas como Duolingo, con la intensidad de una War Room real.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 mt-16">
          {solutions.map((solution, index) => (
            <div
              key={index}
              className="relative rounded-lg border border-border/60 bg-background/50 p-6 transition-all hover:border-accent/25 hover:bg-background"
            >
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10">
                <solution.icon className="h-6 w-6 text-accent" />
              </div>
              <h3 className="font-mono text-lg font-semibold mb-2">{solution.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{solution.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 rounded-lg border border-accent/25 bg-accent/5 p-8">
          <div className="flex items-start gap-4">
            <Users className="h-6 w-6 text-accent mt-1 flex-shrink-0" />
            <div>
              <h3 className="font-mono text-xl font-semibold mb-2">
                Entrenamiento real para incidentes reales
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                Cyb3rChallenge no solo enseña conceptos — simula la experiencia completa de Incident Response.
                Tu equipo practica la toma de decisiones bajo presión, valida respuestas técnicas y aprende de
                escenarios que reflejan las amenazas que realmente van a enfrentar. Cuando llegue un incidente real,
                ya lo habrán vivido antes.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
