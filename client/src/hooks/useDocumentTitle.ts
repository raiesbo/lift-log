import { useEffect } from 'react'
import { useTitleStore } from '../store/titleStore'

const SUFFIX = 'Lift Log'

/**
 * Names the route — in the browser's chrome, and to `RouteAnnouncer`.
 *
 * Every route reported the title from `index.html`, "Lift Log", five times over. So a route change
 * was silent to a screen reader, and the back stack, the tab strip and the installed app's window
 * title could not tell the Log page from a routine editor. WCAG 2.4.2 is written for documents,
 * and a client-side route change is the document change it means.
 *
 * Takes the title the page already knows rather than reading a route `handle`, because two of them
 * are only knowable at render: a day page is titled by its date, the editor by its routine's name,
 * and the second can change while the page is mounted.
 *
 * **`null` means "not named yet", and is not the same as an empty title.** A page still reading its
 * record leaves the document title alone rather than flashing "Unknown" on the way to the real one,
 * and `RouteAnnouncer` waits for the real one rather than announcing the previous page's name.
 */
export function useDocumentTitle(title: string | null): void {
  const setTitle = useTitleStore((state) => state.setTitle)

  useEffect(() => {
    setTitle(title)
    if (title !== null) document.title = title === SUFFIX ? SUFFIX : `${title} · ${SUFFIX}`
  }, [title, setTitle])

  // Clearing on unmount is what makes "not named yet" reachable a second time: without it, the
  // next route's announcer would see the departing page's title still sitting in the store and
  // announce that instead of waiting.
  useEffect(() => () => setTitle(null), [setTitle])
}
