import { create } from 'zustand'

const STORAGE_KEY = 'lift-log:bodyweight'

export function getInitialBodyweight(): number | null {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored === null) return null

  const parsed = Number(stored)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

interface SettingsState {
  /** The user's bodyweight in kg, or null when not configured yet. */
  bodyweight: number | null
  setBodyweight: (kg: number | null) => void
}

export const useSettingsStore = create<SettingsState>((set) => ({
  bodyweight: getInitialBodyweight(),
  setBodyweight: (kg) => {
    const next = kg !== null && Number.isFinite(kg) && kg > 0 ? kg : null
    if (next === null) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, String(next))
    set({ bodyweight: next })
  },
}))
