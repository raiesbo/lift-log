import { useCallback, useEffect, useRef, useState } from 'react'
import { SCROLL_BEHAVIOR } from '../lib/motion'

/**
 * How long a logged set stays lit. **Matches `set-stamped` in `SessionSets.css` — change one and
 * change the other.** The hold is the point: mid-set, in a dim room, a 200ms confirmation is one
 * you blink through.
 */
const STAMP_HOLD_MS = 2600

/**
 * The stamp — this app's entire confirmation vocabulary — shared by the two pages that log a set.
 * A new set lands inside its exercise group rather than at the end of the list, so the stamped row
 * has to be scrolled to or a set added late in a long session is confirmed below the fold.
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
    row?.scrollIntoView({ block: 'nearest', behavior: SCROLL_BEHAVIOR })
  }, [flashedSetId])

  /** A write that returned no id — a set that no longer exists — stamps nothing. */
  const stamp = useCallback((setId: string | undefined) => {
    if (setId) setFlashedSetId(setId)
  }, [])

  return { sessionRef, flashedSetId, stamp }
}
