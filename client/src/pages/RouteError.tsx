import { Link, useRouteError } from 'react-router'
import { AlertIcon } from '../components/icons'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

/**
 * What a route renders when it throws.
 *
 * Without it react-router draws its own default — "Unexpected Application Error!", unstyled, in
 * the system font — in an app that goes to the trouble of theming the selection highlight, the
 * caret and the scrollbar so nothing ships from no world at all. The likeliest way to reach it is
 * not a bug: it is a split chunk that fails to resolve because workbox had not finished precaching
 * before the device went offline, which is a normal state here.
 *
 * Mounted on each child route rather than on the shell, so the header survives and the tabs are
 * still there to leave by. The shell carries one too, as the backstop for the case where
 * `AppLayout` itself is what threw — that one has no header to keep.
 */
function RouteError() {
  const error = useRouteError()
  useDocumentTitle('Something broke')

  // Shown, not swallowed: this app's only user is the person who can fix it, and a message with
  // nothing in it is the thing that makes a bug unreportable.
  const detail = error instanceof Error ? error.message : null

  return (
    <main className="page" id="main">
      <div className="page-head">
        <h1>Something broke</h1>
      </div>

      <div className="page-columns">
        <div className="placard">
          <div className="empty">
            <AlertIcon />
            <p>
              This screen didn&apos;t load. Your log is untouched — it&apos;s on this device, not in the
              part that failed.
            </p>
            {detail && <p className="setting-hint is-error">{detail}</p>}
            <Link to="/" className="btn">
              Back to the log
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}

export default RouteError
