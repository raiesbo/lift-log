import { useEffect } from 'react'

/**
 * Keeps the screen on while `active`. Fails soft everywhere — the API is missing on older Safari and
 * refused in a hidden tab — because a dimmed screen is an inconvenience, never an error.
 *
 * The browser drops the lock whenever the page is hidden, so it is taken again on every return to
 * visible for as long as `active` holds.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return

    let sentinel: WakeLockSentinel | null = null
    let released = false

    function acquire() {
      navigator.wakeLock
        .request('screen')
        .then((next) => {
          if (released) void next.release().catch(() => {})
          else sentinel = next
        })
        .catch(() => {})
    }

    function reacquire() {
      if (document.visibilityState === 'visible' && (!sentinel || sentinel.released)) acquire()
    }

    acquire()
    document.addEventListener('visibilitychange', reacquire)
    return () => {
      released = true
      document.removeEventListener('visibilitychange', reacquire)
      void sentinel?.release().catch(() => {})
    }
  }, [active])
}
