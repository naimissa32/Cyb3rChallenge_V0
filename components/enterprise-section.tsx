import { BarChart3, FileText, Users, ClipboardList, Cpu, FileDown, History, Headphones } from "lucide-react"

interface TeamFeature {
  icon: React.ElementType
  title: string
  description: string
}

const teamFeatures: TeamFeature[] = [
  {
    icon: BarChart3,
    title: "CISO Dashboard",
    description: "Métricas de rendimiento del equipo en tiempo real.",
  },
  {
    icon: FileText,
    title: "Security Posture Report",
    description: "Reportes detallados por challenge y analista.",
  },
  {
    icon: Users,
    title: "Hasta 20 analistas",
    description: "Escala tu equipo de seguridad sin fricciones.",
  },
  {
    icon: ClipboardList,
    title: "Asignar challenges",
    description: "Asigná challenges específicos a miembros del equipo.",
  },
  {
    icon: Cpu,
    title: "20 generaciones IA",
    description: "Cada analista genera challenges personalizados.",
  },
  {
    icon: FileDown,
    title: "Export PDF",
    description: "Reportes exportables para auditorías y compliance.",
  },
  {
    icon: History,
    title: "Historial completo",
    description: "Tracking de progreso individual y grupal.",
  },
  {
    icon: Headphones,
    title: "Soporte prioritario",
    description: "Asistencia dedicada para tu equipo.",
  },
]

export function EnterpriseSection() {
  return (
    <section id="equipos" className="py-24 border-t border-white/5 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="font-mono text-xs uppercase tracking-wider text-green-500">Para equipos</span>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tight sm:text-4xl">
            Entrená a todo tu equipo
          </h2>
          <p className="mt-4 text-sm text-white/50">
            El plan Team incluye todo lo que necesita un equipo de seguridad para entrenar, medir y mejorar.
          </p>
        </div>

        <div className="mx-auto mt-16 grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {teamFeatures.map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl border border-white/5 bg-[#141414] p-6 transition-all duration-300 hover:border-green-500/30"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10 text-green-500">
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-mono text-sm font-semibold">{feature.title}</h3>
              <p className="mt-2 text-xs text-white/50">{feature.description}</p>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-16 max-w-2xl rounded-2xl border border-green-500/30 bg-gradient-to-b from-green-500/10 to-transparent p-8 text-center sm:p-12">
          <h3 className="font-mono text-xl font-bold">¿Listo para escalar?</h3>
          <p className="mt-4 text-sm text-white/50">
            Hablá con nuestro equipo y armá el plan ideal para tu organización.
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-center">
            <a
              href="mailto:team@cyb3rchallenge.com"
              className="inline-flex items-center justify-center rounded-lg bg-green-500 px-6 py-3 text-sm font-semibold text-black transition-colors duration-200 hover:bg-green-400"
            >
              Contactar al equipo
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
