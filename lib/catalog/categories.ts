/**
 * Catalog category definitions.
 *
 * 8 categories covering the main attack surfaces in cybersecurity.
 * Each category maps to relevant tech stacks from the onboarding flow
 * for personalized recommendations.
 */

import type { CategoryMeta, CatalogCategory } from "@/types/catalog"

export const CATALOG_CATEGORIES: CategoryMeta[] = [
  {
    id: "cloud",
    label: "Cloud",
    description: "Ataques a infraestructura cloud: IAM, storage, compute, serverless",
    icon: "Cloud",
    color: "text-sky-400",
    relevantStacks: ["aws", "gcp", "azure", "terraform"],
  },
  {
    id: "container",
    label: "Container & K8s",
    description: "Escape de contenedores, RBAC bypass, supply chain de imágenes",
    icon: "Container",
    color: "text-purple-400",
    relevantStacks: ["kubernetes", "docker"],
  },
  {
    id: "ransomware",
    label: "Ransomware",
    description: "Detección, contención y recuperación de ataques de ransomware",
    icon: "Lock",
    color: "text-red-400",
    relevantStacks: ["windows-ad", "linux", "on-premise"],
  },
  {
    id: "network",
    label: "Network",
    description: "Movimiento lateral, reconocimiento interno, pivoting",
    icon: "Network",
    color: "text-amber-400",
    relevantStacks: ["linux", "windows-ad", "on-premise"],
  },
  {
    id: "identity",
    label: "Identity",
    description: "Phishing, credential stuffing, MFA bypass, SSO abuse",
    icon: "Fingerprint",
    color: "text-emerald-400",
    relevantStacks: ["windows-ad", "azure", "github-gitlab"],
  },
  {
    id: "web-api",
    label: "Web & API",
    description: "SSRF, API key exposure, JWT abuse, injection attacks",
    icon: "Globe",
    color: "text-blue-400",
    relevantStacks: ["aws", "gcp", "azure", "github-gitlab"],
  },
  {
    id: "supply-chain",
    label: "Supply Chain",
    description: "Dependency confusion, CI/CD poisoning, compromiso de terceros",
    icon: "Link",
    color: "text-orange-400",
    relevantStacks: ["github-gitlab", "docker", "kubernetes"],
  },
  {
    id: "apt-zero-day",
    label: "APT & Zero-Day",
    description: "Amenazas persistentes avanzadas, exploits zero-day, living off the land",
    icon: "Skull",
    color: "text-rose-400",
    relevantStacks: ["linux", "windows-ad", "on-premise", "splunk-siem", "crowdstrike-edr"],
  },
]

export const CATEGORY_MAP: Record<CatalogCategory, CategoryMeta> =
  Object.fromEntries(CATALOG_CATEGORIES.map((c) => [c.id, c])) as Record<CatalogCategory, CategoryMeta>

export function getCategoryByStack(stacks: string[]): CatalogCategory[] {
  if (stacks.length === 0) return CATALOG_CATEGORIES.map((c) => c.id)

  return CATALOG_CATEGORIES
    .filter((cat) => cat.relevantStacks.some((s) => stacks.includes(s)))
    .map((c) => c.id)
}
