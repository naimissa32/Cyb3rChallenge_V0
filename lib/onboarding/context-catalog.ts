/**
 * Context Catalog — Catálogo de contextos organizacionales.
 *
 * Espejo en código del seed de la tabla `contexts` en DB.
 * Para agregar un contexto nuevo: agregar aquí + en prisma/seed.ts.
 */

export interface ContextDefinition {
  id: string
  label: string
  description: string
}

export const CONTEXT_CATALOG: Record<string, ContextDefinition> = {
  enterprise: {
    id: "enterprise",
    label: "Empresa grande",
    description: "+500 empleados, equipo dedicado, procesos formales de IR",
  },
  medium: {
    id: "medium",
    label: "Empresa mediana",
    description: "50–500 empleados, stack mixto, múltiples responsabilidades",
  },
  startup: {
    id: "startup",
    label: "Startup",
    description: "Menos de 50 personas, velocidad sobre proceso, cloud-first",
  },
  independent: {
    id: "independent",
    label: "Independiente",
    description: "Freelance, auditoría externa, consultor de seguridad",
  },
  gobierno: {
    id: "gobierno",
    label: "Gobierno",
    description: "Sector público, organismos regulatorios, infraestructura crítica",
  },
  academia: {
    id: "academia",
    label: "Academia",
    description: "Universidad, instituto de investigación, educación técnica",
  },
}

export const CONTEXT_CATALOG_LIST: ContextDefinition[] = [
  CONTEXT_CATALOG["enterprise"]!,
  CONTEXT_CATALOG["medium"]!,
  CONTEXT_CATALOG["startup"]!,
  CONTEXT_CATALOG["independent"]!,
  CONTEXT_CATALOG["gobierno"]!,
  CONTEXT_CATALOG["academia"]!,
]

export type CompanyContextId = keyof typeof CONTEXT_CATALOG
