"use client"

import { useEffect } from "react"
import { useSimulationStore } from "@/store/simulation-store"
import { BriefScreen } from "@/components/simulation/brief-screen"
import type { Scenario } from "@/types/simulation"

const MOCK_SCENARIO: Scenario = {
  id: "CVE38-8417-A",
  title: "AWS IAM: Detección de Escalada de Privilegios por Rol Sobrepermisado",
  subtitle: "Servicio con IAM sobrepermisado permite escalada de privilegios",
  narrative:
    "05:28 UTC, LUNES — Una alerta automática de CloudTrail indica actividad inusual del rol svc-api-prod en la cuenta principal de AWS. Tu equipo recibe notificación: el servicio realizó cientos de llamadas API inusuales a IAM en pocos minutos, justo antes de la ventana de mantenimiento para el core bancario. El acceso indebido a IAM puede permitir que un atacante obtenga control total sobre recursos críticos. La auditoría SOX es mañana a primera hora y toda evidencia debe preservarse.",
  difficulty: "easy",
  category: "cloud",
  estimatedMinutes: "15",
  objectives: [
    "Identificar el rol IAM comprometido y su alcance de permisos",
    "Preservar evidencia de CloudTrail antes de cualquier contención",
    "Contener el acceso sin interrumpir el servicio de core bancario",
    "Documentar el vector de ataque para el reporte SOX",
  ],
  stages: [
    {
      id: "alert",
      label: "Alerta Inicial",
      objective: "Verificar y contextualizar la alerta",
      durationSeconds: 150,
    },
    {
      id: "investigation",
      label: "Investigación",
      objective: "Recolectar evidencia para entender el alcance",
      durationSeconds: 240,
    },
    {
      id: "discovery",
      label: "Descubrimiento",
      objective: "Determinar cómo y hasta dónde avanzó el atacante",
      durationSeconds: 180,
    },
    {
      id: "containment",
      label: "Contención y Erradicación",
      objective: "Detener la amenaza y eliminar persistencia",
      durationSeconds: 180,
    },
  ],
  nodes: [],
  edges: [],
  actions: [],
  artifacts: [],
  attackerEvents: [],
  initialChat: [],
  actionEffects: {},
  optimalSequence: [],
}

export default function BriefPreviewPage() {
  const setScenario = useSimulationStore((s) => s.setScenario)

  useEffect(() => {
    setScenario(MOCK_SCENARIO)
  }, [setScenario])

  return <BriefScreen />
}
