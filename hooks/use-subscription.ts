"use client"

import { useState, useEffect } from "react"

export type SubscriptionTier = "free" | "pro" | "team"

export interface SubscriptionData {
  tier: SubscriptionTier
  status: string
  generationsUsed: number
  generationsLimit: number
  challengesPlayed: number
  activeDays: number
}

interface UseSubscriptionReturn {
  subscription: SubscriptionData | null
  isLoading: boolean
  isPro: boolean
  isTeam: boolean
  hasProAccess: boolean // true for pro and team
}

export function useSubscription(): UseSubscriptionReturn {
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function fetchSubscription(): Promise<void> {
      try {
        const res = await fetch("/api/billing/subscription")
        if (!res.ok) return
        const json = (await res.json()) as { success: boolean; data?: SubscriptionData }
        if (!cancelled && json.success && json.data) {
          setSubscription(json.data)
        }
      } catch {
        // silently fail — default to free-level display
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void fetchSubscription()
    return () => { cancelled = true }
  }, [])

  const tier = subscription?.tier ?? "free"
  const isPro = tier === "pro"
  const isTeam = tier === "team"
  const hasProAccess = isPro || isTeam

  return { subscription, isLoading, isPro, isTeam, hasProAccess }
}
