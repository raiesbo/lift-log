import { create } from 'zustand'

/**
 * The current route's name, held so two things can share one string: the document title and the
 * announcement a screen reader hears on navigation.
 *
 * UI state with no Dexie row behind it, like `syncStore`'s session — it is derived from whatever
 * page is mounted and is meaningless once that page is gone. `null` means the page has not named
 * itself yet, which the day route and the routine editor genuinely cannot do until they have read.
 */
interface TitleState {
  title: string | null
  setTitle: (title: string | null) => void
}

export const useTitleStore = create<TitleState>((set) => ({
  title: null,
  setTitle: (title) => set({ title }),
}))
