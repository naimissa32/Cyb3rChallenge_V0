/**
 * Stack Catalog — Catálogo de tecnologías disponibles.
 *
 * Espejo en código del seed de la tabla `stacks` en DB.
 * Para agregar un stack nuevo: agregar aquí + en prisma/seed.ts.
 */

export type StackGroup =
  | "cloud"
  | "infra"
  | "os"
  | "iac"
  | "cicd"
  | "siem"
  | "edr"
  | "iam"
  | "other"

export interface StackDefinition {
  id: string
  label: string
  group: StackGroup
}

export const STACK_CATALOG: Record<string, StackDefinition> = {
  // Cloud
  aws:   { id: "aws",   label: "AWS",          group: "cloud" },
  azure: { id: "azure", label: "Azure",         group: "cloud" },
  gcp:   { id: "gcp",   label: "GCP",           group: "cloud" },
  oci:   { id: "oci",   label: "Oracle Cloud",  group: "cloud" },

  // Infra / Containers
  kubernetes: { id: "kubernetes", label: "Kubernetes", group: "infra" },
  docker:     { id: "docker",     label: "Docker",     group: "infra" },
  openshift:  { id: "openshift",  label: "OpenShift",  group: "infra" },

  // OS
  linux:      { id: "linux",      label: "Linux",                  group: "os" },
  "windows-ad": { id: "windows-ad", label: "Windows / Active Directory", group: "os" },
  macos:      { id: "macos",      label: "macOS",                  group: "os" },

  // IaC
  terraform: { id: "terraform", label: "Terraform",     group: "iac" },
  ansible:   { id: "ansible",   label: "Ansible",       group: "iac" },
  pulumi:    { id: "pulumi",    label: "Pulumi",         group: "iac" },

  // CI/CD
  "github-gitlab": { id: "github-gitlab", label: "GitHub / GitLab", group: "cicd" },
  jenkins:         { id: "jenkins",        label: "Jenkins",         group: "cicd" },

  // SIEM
  "splunk-siem":   { id: "splunk-siem",   label: "Splunk / SIEM",        group: "siem" },
  "elk-siem":      { id: "elk-siem",      label: "ELK / SIEM",           group: "siem" },
  "sentinel-siem": { id: "sentinel-siem", label: "Microsoft Sentinel",   group: "siem" },

  // EDR
  "crowdstrike-edr": { id: "crowdstrike-edr", label: "CrowdStrike / EDR",  group: "edr" },
  "carbonblack-edr": { id: "carbonblack-edr", label: "Carbon Black / EDR", group: "edr" },

  // IAM
  "okta-iam":  { id: "okta-iam",  label: "Okta / IAM",      group: "iam" },
  "azure-ad":  { id: "azure-ad",  label: "Azure AD / IAM",  group: "iam" },

  // Other
  "on-premise": { id: "on-premise", label: "On-premise",                            group: "other" },
  serverless:   { id: "serverless", label: "Serverless (Lambda, Cloud Functions)",  group: "other" },
  "iot-ot":     { id: "iot-ot",     label: "IoT / OT stack",                        group: "other" },
  databases:    { id: "databases",  label: "Databases (MySQL, Postgres, MongoDB)",  group: "other" },
  saas:         { id: "saas",       label: "SaaS (O365, Google Workspace, Slack)",  group: "other" },
  networking:   { id: "networking", label: "Networking (Firewalls, VPN, Zero Trust)", group: "other" },
}

export const STACK_CATALOG_LIST: StackDefinition[] = Object.values(STACK_CATALOG)

/** Stacks agrupados para la UI */
export const STACK_BY_GROUP: Record<StackGroup, StackDefinition[]> = {
  cloud:  STACK_CATALOG_LIST.filter((s) => s.group === "cloud"),
  infra:  STACK_CATALOG_LIST.filter((s) => s.group === "infra"),
  os:     STACK_CATALOG_LIST.filter((s) => s.group === "os"),
  iac:    STACK_CATALOG_LIST.filter((s) => s.group === "iac"),
  cicd:   STACK_CATALOG_LIST.filter((s) => s.group === "cicd"),
  siem:   STACK_CATALOG_LIST.filter((s) => s.group === "siem"),
  edr:    STACK_CATALOG_LIST.filter((s) => s.group === "edr"),
  iam:    STACK_CATALOG_LIST.filter((s) => s.group === "iam"),
  other:  STACK_CATALOG_LIST.filter((s) => s.group === "other"),
}

export const STACK_GROUP_LABELS: Record<StackGroup, string> = {
  cloud:  "Cloud",
  infra:  "Infra / Containers",
  os:     "Sistema Operativo",
  iac:    "IaC",
  cicd:   "CI/CD",
  siem:   "SIEM",
  edr:    "EDR",
  iam:    "IAM",
  other:  "Otros",
}

export type TechStackId = keyof typeof STACK_CATALOG
