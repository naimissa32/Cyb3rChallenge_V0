/**
 * Framework Selector
 *
 * Derives the appropriate evaluation framework from user/team context.
 * Rules are ordered by specificity: regulations override sector+size defaults.
 *
 * This is a pure function — no side effects, no DB calls.
 * Used by both the generate endpoint (individual) and TeamProfile setup.
 */

import type { EvaluationFramework } from "@/lib/simulation/rubric-engine"

interface FrameworkInput {
  sector?: string | null
  companySize?: string | null
  regulations?: string[]
}

/**
 * Derive the evaluation framework from user/team context.
 *
 * Priority order:
 * 1. Regulated industries (HIPAA → NIST, PCI-DSS → CIS-IG2, SOX → CIS-IG2)
 * 2. Enterprise/large orgs → NIST-800-61
 * 3. Small orgs (1-50) → CIS-IG1 (practical, achievable)
 * 4. Default → CIS-IG1 (most accessible baseline)
 */
export function deriveEvaluationFramework(input: FrameworkInput): EvaluationFramework {
  const { sector, companySize, regulations = [] } = input

  // Regulated industries take precedence over size
  if (regulations.includes("hipaa")) return "NIST-800-61"
  if (regulations.includes("pci-dss")) return "CIS-IG2"
  if (regulations.includes("sox")) return "CIS-IG2"
  if (regulations.includes("gdpr")) return "ISO-27001"

  // Sector-specific overrides
  if (sector === "healthcare") return "NIST-800-61"
  if (sector === "government") return "NIST-800-61"

  // Size-based defaults
  if (companySize === "5000+") return "NIST-800-61"
  if (companySize === "501-5000") return "CIS-IG2"
  if (sector === "finance" && companySize && companySize !== "1-50") return "CIS-IG2"

  // Small orgs and startups: CIS-IG1 (most practical, won't overwhelm)
  if (companySize === "1-50") return "CIS-IG1"
  if (sector === "startup-saas") return "CIS-IG1"

  // Safe default
  return "CIS-IG1"
}

/**
 * Human-readable label for display in the UI.
 */
export function getFrameworkLabel(framework: EvaluationFramework): string {
  const labels: Record<EvaluationFramework, string> = {
    "NIST-800-61": "NIST SP 800-61 Rev.2",
    "CIS-IG1":     "CIS Controls v8 — IG1",
    "CIS-IG2":     "CIS Controls v8 — IG2",
    "ISO-27001":   "ISO/IEC 27001:2022",
  }
  return labels[framework]
}
