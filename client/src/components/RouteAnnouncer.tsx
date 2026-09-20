import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useTitleStore } from '../store/titleStore'

/**
 * Says the page's name when the route changes.
 *
 * A client-side navigation replaces the whole view and moves no focus, so without this a screen
 * reader was told nothing at all — the header tabs are this app's only navigation, and using one
 * was silent.
 *
 * Announcing rather than moving focus is deliberate. Focus would fight the two places that already
 * claim it on arrival — the Log page's `?exercise` seed and the routine editor's reorder buttons —
 * and the app already has a live-region vocabulary (`LiveAnnouncer`) that costs a sighted user
 * nothing.
 *
 * It waits for a title rather than announcing whatever is current, because the routine editor
 * cannot name itself until `planStore` has read. One announcement per navigation: `announcedFor`
 * holds the pathname already spoken, so a rename inside the editor updates the document title
 * without saying it out loud again.
 */
function RouteAnnouncer() {
  const { pathname } = useLocation()
  const title = useTitleStore((state) => state.title)
  const [message, setMessage] = useState('')
  const announcedFor = useRef<string | null>(null)
  const isFirstRender = useRef(true)

  useEffect(() => {
    // The first render is an arrival, not a navigation: the page is already what was asked for,
    // and announcing it would talk over the screen reader reading the document.
    if (isFirstRender.current) {
      isFirstRender.current = false
      announcedFor.current = pathname
      return
    }
    if (announcedFor.current === pathname || title === null) return

    announcedFor.current = pathname
    setMessage(title)
  }, [pathname, title])

  return (
    <p className="sr-only" role="status">
      {message}
    </p>
  )
}

export default RouteAnnouncer
