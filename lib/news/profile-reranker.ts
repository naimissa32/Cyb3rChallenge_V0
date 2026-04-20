/**
 * Reranks news items based on user's tech stack.
 *
 * Scores each item by how many stack-related keywords appear
 * in its title and summary. Higher-scoring items appear first.
 * Items without matches keep their original order (by relevanceScore).
 */

import type { NewsItem } from "@/types/news"

const STACK_KEYWORDS: Record<string, string[]> = {
  aws:              ["aws", "amazon web services", "s3", "ec2", "lambda", "iam", "cloudfront", "rds"],
  gcp:              ["gcp", "google cloud", "bigquery", "cloud run", "gke"],
  azure:            ["azure", "microsoft cloud", "entra", "active directory"],
  kubernetes:       ["kubernetes", "k8s", "kubectl", "kubelet", "helm", "container orchestration"],
  docker:           ["docker", "container", "dockerfile", "containerized"],
  linux:            ["linux", "ubuntu", "debian", "centos", "kernel", "systemd"],
  "windows-ad":     ["windows", "active directory", "ntlm", "kerberos", "domain controller"],
  terraform:        ["terraform", "infrastructure as code", "iac", "hashicorp"],
  "github-gitlab":  ["github", "gitlab", "ci/cd", "pipeline", "actions", "repository"],
  "splunk-siem":    ["splunk", "siem", "log analysis", "security monitoring"],
  "crowdstrike-edr":["crowdstrike", "edr", "endpoint detection", "falcon"],
  "on-premise":     ["on-premise", "on-prem", "data center", "physical server"],
}

interface RankedNewsItem extends NewsItem {
  relevantToStack: boolean
}

export function rerankByProfile(items: NewsItem[], userStacks: string[]): RankedNewsItem[] {
  if (userStacks.length === 0) {
    return items.map((item) => ({ ...item, relevantToStack: false }))
  }

  // Build a flat list of keywords from the user's stacks
  const keywords = userStacks.flatMap((stack) => STACK_KEYWORDS[stack] ?? [stack.toLowerCase()])

  return items
    .map((item) => {
      const text = `${item.title} ${item.summary}`.toLowerCase()
      const matchCount = keywords.filter((kw) => text.includes(kw)).length

      return {
        ...item,
        relevantToStack: matchCount > 0,
        _score: matchCount,
      }
    })
    .sort((a, b) => b._score - a._score || b.relevanceScore - a.relevanceScore)
    .map(({ _score: _, ...rest }) => rest)
}
