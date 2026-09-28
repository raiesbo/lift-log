import { create } from 'zustand'
import { readPref, writePref } from '../lib/prefs'

const KEY = 'lift-log:rest-started-at'

/**
 * The rest timer is a start time, never a countdown. An installed PWA is suspended between sets
 * far more often than it is closed, and a JS interval does not run while suspended — a countdown
 * would resume where it froze, where a timestamp resumes at the right time. Kept in
 * `localStorage` for the same reason: a resume that reloads the page is still the same rest.
 */
function readStartedAt(): number | null {
  const stored = Number(readPref(KEY))
  return Number.isFinite(stored) && stored > 0 ? stored : null
}

/** A refused write still runs the timer for this launch; only a reload would lose it. */
function writeStartedAt(startedAt: number | null): void {
  writePref(KEY, startedAt === null ? null : String(startedAt))
}

interface RestState {
  startedAt: number | null
  start: () => void
  stop: () => void
}

export const useRestStore = create<RestState>((set) => ({
  startedAt: readStartedAt(),
  start: () => {
    const startedAt = Date.now()
    writeStartedAt(startedAt)
    set({ startedAt })
  },
  stop: () => {
    writeStartedAt(null)
    set({ startedAt: null })
  },
}))
