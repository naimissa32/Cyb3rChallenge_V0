import { create } from "zustand"
import { persist } from "zustand/middleware"

interface NewsStoreState {
  taggedIds: string[]
  toggleTag: (id: string) => void
  clearTags: () => void
  isTagged: (id: string) => boolean
}

export const useNewsStore = create<NewsStoreState>()(
  persist(
    (set, get) => ({
      taggedIds: [],

      toggleTag: (id: string) =>
        set((state) => ({
          taggedIds: state.taggedIds.includes(id)
            ? state.taggedIds.filter((x) => x !== id)
            : [...state.taggedIds, id],
        })),

      clearTags: () => set({ taggedIds: [] }),

      isTagged: (id: string) => get().taggedIds.includes(id),
    }),
    { name: "cyb3r-news-tagged" }
  )
)
