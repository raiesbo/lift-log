import { create } from 'zustand'

const KEY = 'lift-log:rest-started-at'

/**
 * The rest timer is a start time, never a countdown. An installed PWA is suspended between sets
 * far more often than it is closed, and a JS interval does not run while suspended — a countdown
 * would resume where it froze, where a timestamp resumes at the right time. Kept in
 * `localStorage` for the same reason: a resume that reloads the page is still the same rest.
 */
function readStartedAt(): number | null {
  try {
    const stored = Number(localStorage.getItem(KEY))
    return Number.isFinite(stored) && stored > 0 ? stored : null
  } catch {
    return null
  }
}

function writeStartedAt(startedAt: number | null): void {
  try {
    if (startedAt === null) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, String(startedAt))
  } catch {
    // The timer still runs for this launch; only a reload would lose it.
  }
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
