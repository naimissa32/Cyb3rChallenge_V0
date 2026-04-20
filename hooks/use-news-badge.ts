/**
 * Hook: useNewsBadge
 *
 * Compares the latest news fetch timestamp against the user's
 * last-seen timestamp in localStorage. Returns true if there
 * are unseen news items.
 */

import { useEffect, useState } from "react"

const STORAGE_KEY = "cyb3r_lastNewsSeenAt"

export function useNewsBadge(): { hasNew: boolean; markSeen: () => void } {
  const [hasNew, setHasNew] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return

    fetch("/api/news?category=All")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { data?: { fetchedAt: string } } | null) => {
        if (!json?.data?.fetchedAt) return

        const lastSeen = localStorage.getItem(STORAGE_KEY)
        if (!lastSeen) {
          setHasNew(true)
          return
        }

        const lastSeenDate = new Date(lastSeen).getTime()
        const fetchedDate = new Date(json.data.fetchedAt).getTime()
        setHasNew(fetchedDate > lastSeenDate)
      })
      .catch(() => {})
  }, [])

  function markSeen(): void {
    if (typeof window === "undefined") return
    localStorage.setItem(STORAGE_KEY, new Date().toISOString())
    setHasNew(false)
  }

  return { hasNew, markSeen }
}
