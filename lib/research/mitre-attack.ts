/**
 * MITRE ATT&CK API Client
 * 
 * MITRE ATT&CK Framework API client for querying attack techniques, tactics, and procedures.
 * Documentation: https://attack.mitre.org/resources/working-with-attack/
 */

import type { ResearchQuery } from '@/types/research'

const MITRE_ATTACK_API_BASE = 'https://attack.mitre.org/api'
const DEFAULT_TIMEOUT = 10000 // 10 seconds

interface MITRETechnique {
  id: string
  name: string
  description: string
  url: string
  tactics: string[]
  platforms: string[]
  kill_chain_phases: Array<{
    kill_chain_name: string
    phase_name: string
  }>
  detection: string[]
  mitigation: Array<{
    mitigation_id: string
    mitigation_name: string
  }>
}

interface MITRETactic {
  id: string
  name: string
  description: string
  url: string
  techniques: string[]
}

/**
 * Query MITRE ATT&CK API for techniques
 * 
 * @param query - Research query with topic and keywords
 * @returns Array of MITRE techniques
 */
export async function queryMITREAttack(query: ResearchQuery): Promise<MITRETechnique[]> {
  try {
    const keywords = [query.topic, ...(query.keywords || [])].map(k => k.toLowerCase())
    
    // Create AbortController for timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT)

    try {
      // Fetch all techniques
      const response = await fetch(`${MITRE_ATTACK_API_BASE}/techniques/`, {
        headers: {
          'Accept': 'application/json',
        },
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        // Return empty array instead of throwing to allow graceful degradation
        console.warn(`MITRE ATT&CK API error: ${response.status} ${response.statusText}`)
        return []
      }

      const data: MITRETechnique[] = await response.json()
      
      // Validate data is an array
      if (!Array.isArray(data)) {
        console.warn('MITRE ATT&CK API returned invalid data structure')
        return []
      }

      // Filter by keywords
      const filtered = data.filter((technique) => {
        const searchText = `${technique.id} ${technique.name} ${technique.description}`.toLowerCase()
        return keywords.some(k => searchText.includes(k))
      })

      // Limit results
      return filtered.slice(0, query.maxResults || 20)
    } catch (error) {
      clearTimeout(timeoutId)
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('MITRE ATT&CK API request timeout')
      }
      throw error
    }
  } catch (error) {
    console.error('Error querying MITRE ATT&CK API:', error)
    // Return empty array instead of throwing to allow other sources to work
    return []
  }
}

/**
 * Get MITRE ATT&CK tactics
 */
export async function getMITRETactics(): Promise<MITRETactic[]> {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT)

    try {
      const response = await fetch(`${MITRE_ATTACK_API_BASE}/tactics/`, {
        headers: {
          'Accept': 'application/json',
        },
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new Error(`MITRE ATT&CK API error: ${response.status} ${response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      clearTimeout(timeoutId)
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('MITRE ATT&CK API request timeout')
      }
      throw error
    }
  } catch (error) {
    console.error('Error fetching MITRE ATT&CK tactics:', error)
    return []
  }
}

/**
 * Get technique by ID
 */
export async function getMITRETechnique(techniqueId: string): Promise<MITRETechnique | null> {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT)

    try {
      const response = await fetch(`${MITRE_ATTACK_API_BASE}/techniques/${techniqueId}/`, {
        headers: {
          'Accept': 'application/json',
        },
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        if (response.status === 404) {
          return null
        }
        throw new Error(`MITRE ATT&CK API error: ${response.status} ${response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      clearTimeout(timeoutId)
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('MITRE ATT&CK API request timeout')
      }
      throw error
    }
  } catch (error) {
    console.error('Error fetching MITRE ATT&CK technique:', error)
    return null
  }
}
