import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * How long a logged set stays lit. **Matches `set-stamped` in `SessionSets.css` — change one and
 * change the other.** The hold is the point: mid-set, in a dim room, a 200ms confirmation is one
 * you blink through.
 */
const STAMP_HOLD_MS = 2600

// Read once at module load, like TrendCharts does: this scroll is JS and knows nothing about the
// CSS media query the rest of the app's motion honours.
const REDUCED_MOTION =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The stamp — this app's entire confirmation vocabulary — shared by the two pages that log a set.
 *
 * It lived in both of them and the copies drifted: only the day page brought the stamped row into
 * view. A new set lands inside its exercise group rather than at the end of the list, so on the
 * Log page — the surface the 2.6s hold was designed for — a set added late in a long session was
 * confirmed several hundred pixels below the fold, and an unseen confirmation is the same as none.
 * One hook means the next fix cannot reach one page and miss the other.
 *
 * Attach `sessionRef` to the element holding the set rows, call `stamp()` with the id a write
 * returns, and hand `flashedSetId` to `SessionSets` as `highlightId`.
 */
export function useSetStamp() {
  const sessionRef = useRef<HTMLElement>(null)
  const [flashedSetId, setFlashedSetId] = useState<string | null>(null)

  useEffect(() => {
    if (!flashedSetId) return
    const timeout = setTimeout(() => setFlashedSetId(null), STAMP_HOLD_MS)
    return () => clearTimeout(timeout)
  }, [flashedSetId])

  // `block: 'nearest'` does nothing when the row is already visible, which is the common case.
  useEffect(() => {
    if (!flashedSetId) return
    const row = sessionRef.current?.querySelector(`[data-set-id="${flashedSetId}"]`)
    row?.scrollIntoView({ block: 'nearest', behavior: REDUCED_MOTION ? 'auto' : 'smooth' })
  }, [flashedSetId])

  /** A write that returned no id — a set that no longer exists — stamps nothing. */
  const stamp = useCallback((setId: string | undefined) => {
    if (setId) setFlashedSetId(setId)
  }, [])

  return { sessionRef, flashedSetId, stamp }
}
