import { useCallback, useEffect, useRef } from 'react'
import { Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import Header from '../components/Header'
import SettingsDrawer from '../components/SettingsDrawer'
import './AppLayout.css'

function AppLayout() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const settingsOpen = searchParams.has('settings')

  const closeSettings = useCallback(() => {
    // Opening pushed a history entry, so pop it — that keeps back/forward honest. On a cold
    // deep-link to /history?settings there's nothing to pop, so strip the param instead.
    if (location.key !== 'default') navigate(-1)
    else setSearchParams({}, { replace: true })
  }, [location.key, navigate, setSearchParams])

  // Hand focus back to the gear once the drawer has actually closed — the trigger lives in
  // Header and stays `inert` (so unfocusable) until this render commits.
  const wasOpen = useRef(settingsOpen)
  useEffect(() => {
    if (wasOpen.current && !settingsOpen) {
      document.querySelector<HTMLElement>('[data-settings-trigger]')?.focus()
    }
    wasOpen.current = settingsOpen
  }, [settingsOpen])

  return (
    <>
      {/* `inert` lets the browser contain focus for us — no hand-rolled focus trap. */}
      <div className="app-shell" inert={settingsOpen || undefined}>
        <Header settingsOpen={settingsOpen} />
        <Outlet />
      </div>
      <SettingsDrawer open={settingsOpen} onClose={closeSettings} />
    </>
  )
}

export default AppLayout
