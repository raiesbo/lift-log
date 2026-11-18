import { useCallback, useEffect, useRef } from 'react'
import { Outlet, useNavigate, useNavigationType, useSearchParams } from 'react-router'
import Header from '../components/Header'
import RouteAnnouncer from '../components/RouteAnnouncer'
import SettingsDrawer from '../components/SettingsDrawer'
import TabBar from '../components/TabBar'
import { warmRoutes } from '../lib/warmRoutes'
import { useT } from '../store/localeStore'
import './AppLayout.css'

function AppLayout() {
  const t = useT()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigationType = useNavigationType()
  const navigate = useNavigate()
  const settingsOpen = searchParams.has('settings')

  // Every route but this shell and the Log page is a separate chunk; pull them in on idle so the
  // split shows up as a smaller cold launch and never as a wait on the first tap of a tab.
  useEffect(warmRoutes, [])

  // Popping is only right when the gear *pushed* an entry for this drawer. A cold deep-link to
  // /history?settings (POP) or the /settings redirect (REPLACE) has no entry of its own, and
  // popping there walks the user out of the app entirely.
  const canPopToClose = useRef(false)
  // navigate(-1) resolves a task later, so an unguarded close would fire again on a repeated
  // Escape keydown or a double tap and pop two entries.
  const closing = useRef(false)

  const closeSettings = useCallback(() => {
    // The backdrop keeps `visibility: visible` (and so keeps taking clicks) for the whole
    // 0.25s close transition, so a second tap lands after the drawer is already shut. Without
    // this guard that tap would `navigate(-1)` again — off the page, or out of the app.
    if (!settingsOpen || closing.current) return
    closing.current = true
    if (canPopToClose.current) navigate(-1)
    else setSearchParams({}, { replace: true })
  }, [settingsOpen, navigate, setSearchParams])

  // Hand focus back to the gear once the drawer has actually closed — the trigger lives in
  // Header and stays `inert` (so unfocusable) until this render commits.
  const wasOpen = useRef(settingsOpen)
  useEffect(() => {
    closing.current = false
    if (settingsOpen) canPopToClose.current = navigationType === 'PUSH'
    if (wasOpen.current && !settingsOpen) {
      document.querySelector<HTMLElement>('[data-settings-trigger]')?.focus()
    }
    wasOpen.current = settingsOpen
  }, [settingsOpen, navigationType])

  return (
    <>
      {/* `inert` lets the browser contain focus for us — no hand-rolled focus trap. */}
      <div className="app-shell" inert={settingsOpen || undefined}>
        {/* First in the DOM so it is the first stop, and inside the shell so the drawer's `inert`
            covers it — a skip link that still took focus behind an open dialog would be the one
            hole in the containment. */}
        <a className="skip-link" href="#main">
          {t('app.skipToContent')}
        </a>
        <RouteAnnouncer />
        <Header settingsOpen={settingsOpen} />
        <Outlet />
        <TabBar />
      </div>
      <SettingsDrawer open={settingsOpen} onClose={closeSettings} />
    </>
  )
}

export default AppLayout
