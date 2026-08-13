/**
 * Resolution Extractor Agent
 * 
 * Extracts information about how vulnerabilities were resolved, including patches,
 * mitigations, workarounds, and best practices.
 */

import type { ResolutionInfo, PatchInfo, MitigationInfo, WorkaroundInfo, ResolutionStep } from '@/types/research'

// Keywords for resolution information
const PATCH_KEYWORDS = [
  'patch', 'fix', 'update', 'upgrade', 'version', 'release',
  'security update', 'security patch', 'hotfix', 'bugfix'
]

const MITIGATION_KEYWORDS = [
  'mitigation', 'mitigate', 'prevent', 'block', 'disable',
  'configuration', 'setting', 'policy', 'restriction', 'limit'
]

const WORKAROUND_KEYWORDS = [
  'workaround', 'temporary', 'interim', 'short-term',
  'alternative', 'bypass', 'avoid', 'circumvent'
]

const BEST_PRACTICE_KEYWORDS = [
  'best practice', 'recommendation', 'guideline', 'should',
  'must', 'required', 'mandatory', 'advisory'
]

// Date patterns
const DATE_PATTERNS = [
  /\d{4}-\d{2}-\d{2}/, // YYYY-MM-DD
  /\d{2}\/\d{2}\/\d{4}/, // MM/DD/YYYY
  /\d{1,2}\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}/i,
  /(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}/i
]

// Version patterns
const VERSION_PATTERNS = [
  /v?\d+\.\d+\.\d+/, // v1.2.3 or 1.2.3
  /v?\d+\.\d+/, // v1.2 or 1.2
  /version\s+\d+/i,
  /release\s+\d+/i
]

/**
 * Extract patches from text
 */
function extractPatches(text: string): PatchInfo[] {
  const patches: PatchInfo[] = []
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)
  
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase()
    
    // Check if sentence mentions a patch
    if (PATCH_KEYWORDS.some(keyword => lower.includes(keyword))) {
      // Extract vendor/product
      const vendor = extractVendor(sentence)
      const product = extractProduct(sentence, vendor)
      
      // Extract version
      const version = extractVersion(sentence)
      
      // Extract date
      const releaseDate = extractDate(sentence)
      
      // Extract URL
      const url = extractURL(sentence)
      
      if (vendor || product || version) {
        patches.push({
          vendor: vendor || 'Unknown',
          product: product || 'Unknown',
          version: version || 'Unknown',
          releaseDate: releaseDate || new Date().toISOString(),
          description: sentence.trim().substring(0, 300),
          downloadUrl: url || undefined,
          cveIds: extractCVEs(sentence)
        })
      }
    }
  }
  
  return patches
}

/**
 * Extract mitigations from text
 */
function extractMitigations(text: string): MitigationInfo[] {
  const mitigations: MitigationInfo[] = []
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)
  
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase()
    
    // Check if sentence mentions mitigation
    if (MITIGATION_KEYWORDS.some(keyword => lower.includes(keyword))) {
      // Determine type
      let type: 'configuration' | 'network' | 'access' | 'monitoring' | 'other' = 'configuration'
      
      if (/network|firewall|iptables|acl/i.test(sentence)) {
        type = 'network'
      } else if (/access|permission|authorization|authentication/i.test(sentence)) {
        type = 'access'
      } else if (/monitor|log|alert|detect/i.test(sentence)) {
        type = 'monitoring'
      }
      
      // Determine effectiveness
      let effectiveness: 'high' | 'medium' | 'low' = 'medium'
      if (/high|strong|effective|recommended/i.test(sentence)) {
        effectiveness = 'high'
      } else if (/low|limited|partial/i.test(sentence)) {
        effectiveness = 'low'
      }
      
      // Extract implementation steps
      const implementation = extractImplementationSteps(sentence)
      
      mitigations.push({
        type,
        description: sentence.trim().substring(0, 500),
        effectiveness,
        steps: implementation ? [implementation] : [sentence.trim()]
      })
    }
  }
  
  return mitigations
}

/**
 * Extract workarounds from text
 */
function extractWorkarounds(text: string): WorkaroundInfo[] {
  const workarounds: WorkaroundInfo[] = []
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)
  
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase()
    
    // Check if sentence mentions workaround
    if (WORKAROUND_KEYWORDS.some(keyword => lower.includes(keyword))) {
      // Determine risk
      let risk: 'low' | 'medium' | 'high' = 'medium'
      if (/high|dangerous|risky|not recommended/i.test(sentence)) {
        risk = 'high'
      } else if (/low|safe|minimal/i.test(sentence)) {
        risk = 'low'
      }
      
      // Extract impact
      const impact = extractImpact(sentence)
      
      const workaroundSteps = extractImplementationSteps(sentence)
      
      workarounds.push({
        description: sentence.trim().substring(0, 500),
        steps: workaroundSteps ? [workaroundSteps] : [sentence.trim()],
        limitations: impact ? [impact] : [],
        temporary: true
      })
    }
  }
  
  return workarounds
}

/**
 * Extract best practices from text
 */
function extractBestPractices(text: string): string[] {
  const practices: string[] = []
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)
  
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase()
    
    // Check if sentence mentions best practice
    if (BEST_PRACTICE_KEYWORDS.some(keyword => lower.includes(keyword))) {
      const practice = sentence.trim()
      if (practice.length > 20 && practice.length < 300) {
        practices.push(practice)
      }
    }
  }
  
  return [...new Set(practices)]
}

/**
 * Build resolution timeline
 */
function buildTimeline(text: string, patches: PatchInfo[]): ResolutionStep[] {
  const steps: ResolutionStep[] = []
  
  // Add patch releases to timeline
  for (const patch of patches) {
    steps.push({
      date: patch.releaseDate,
      action: `Patch released: ${patch.vendor} ${patch.product} ${patch.version}`,
      description: patch.description,
      source: patch.downloadUrl || `${patch.vendor} ${patch.product}`
    })
  }
  
  // Extract other timeline events from text
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)
  
  for (const sentence of sentences) {
    const date = extractDate(sentence)
    if (date) {
      const lower = sentence.toLowerCase()
      let action = 'Resolution step'
      
      if (/discover|found|identified/i.test(lower)) {
        action = 'Vulnerability discovered'
      } else if (/disclose|announce|public/i.test(lower)) {
        action = 'Vulnerability disclosed'
      } else if (/patch|fix|update/i.test(lower)) {
        action = 'Patch released'
      } else if (/mitigate|workaround/i.test(lower)) {
        action = 'Mitigation applied'
      }
      
      steps.push({
        date,
        action,
        description: sentence.trim().substring(0, 300),
        source: extractURL(sentence) || ''
      })
    }
  }
  
  // Sort by date
  steps.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  
  return steps
}

/**
 * Extract vendor name from text
 */
function extractVendor(text: string): string {
  const vendors = ['Microsoft', 'Google', 'AWS', 'Azure', 'Okta', 'Auth0', 'Oracle', 'Apache', 'Nginx', 'Kubernetes', 'Docker']
  
  for (const vendor of vendors) {
    if (text.includes(vendor)) {
      return vendor
    }
  }
  
  return ''
}

/**
 * Extract product name from text
 */
function extractProduct(text: string, vendor?: string): string {
  const products = [
    'Windows', 'Linux', 'macOS',
    'SQL Server', 'PostgreSQL', 'MySQL', 'MongoDB',
    'IIS', 'Apache', 'Nginx',
    'Kubernetes', 'Docker', 'Terraform',
    'Office', 'Exchange', 'SharePoint'
  ]
  
  for (const product of products) {
    if (text.includes(product)) {
      return product
    }
  }
  
  // If vendor is known, try to extract product after vendor name
  if (vendor) {
    const vendorIndex = text.indexOf(vendor)
    if (vendorIndex !== -1) {
      const afterVendor = text.substring(vendorIndex + vendor.length, vendorIndex + vendor.length + 50)
      const words = afterVendor.split(/\s+/).slice(0, 3)
      if (words.length > 0) {
        return words.join(' ')
      }
    }
  }
  
  return ''
}

/**
 * Extract version from text
 */
function extractVersion(text: string): string {
  for (const pattern of VERSION_PATTERNS) {
    const match = text.match(pattern)
    if (match) {
      return match[0].replace(/^v/i, '')
    }
  }
  
  return ''
}

/**
 * Extract date from text
 */
function extractDate(text: string): string {
  for (const pattern of DATE_PATTERNS) {
    const match = text.match(pattern)
    if (match) {
      try {
        const date = new Date(match[0])
        if (!isNaN(date.getTime())) {
          return date.toISOString()
        }
      } catch {
        // Continue
      }
    }
  }
  
  return ''
}

/**
 * Extract URL from text
 */
function extractURL(text: string): string {
  const urlPattern = /https?:\/\/[^\s]+/i
  const match = text.match(urlPattern)
  return match ? match[0] : ''
}

/**
 * Extract implementation steps
 */
function extractImplementationSteps(text: string): string {
  // Look for numbered or bulleted steps
  const stepPattern = /(?:step|1\.|2\.|3\.|•|-)+\s*[^.!?]+/gi
  const matches = text.match(stepPattern)
  
  if (matches && matches.length > 0) {
    return matches.slice(0, 5).join('\n')
  }
  
  return text.trim()
}

/**
 * Extract impact description
 */
function extractImpact(text: string): string {
  const impactKeywords = ['impact', 'affect', 'disrupt', 'limit', 'restrict', 'prevent']
  
  for (const keyword of impactKeywords) {
    const regex = new RegExp(`[^.!?]*${keyword}[^.!?]*`, 'i')
    const match = text.match(regex)
    if (match) {
      return match[0].trim()
    }
  }
  
  return ''
}

/**
 * Extract CVEs from text
 */
function extractCVEs(text: string): string[] {
  const cvePattern = /CVE-\d{4}-\d{4,7}/gi
  const matches = text.match(cvePattern)
  return matches ? [...new Set(matches.map(cve => cve.toUpperCase()))] : []
}

/**
 * Extract resolution information from text
 * 
 * @param text - Text describing resolution, patches, mitigations, etc.
 * @returns ResolutionInfo
 */
export async function extractResolution(text: string): Promise<ResolutionInfo> {
  const patches = extractPatches(text)
  const mitigations = extractMitigations(text)
  const workarounds = extractWorkarounds(text)
  const bestPractices = extractBestPractices(text)
  const timeline = buildTimeline(text, patches)
  
  return {
    patches,
    mitigations,
    workarounds,
    bestPractices,
    timeline
  }
}
