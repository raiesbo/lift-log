import { useCallback, useEffect, useRef } from 'react'
import { Outlet, useNavigate, useNavigationType, useSearchParams } from 'react-router'
import Header from '../components/Header'
import SettingsDrawer from '../components/SettingsDrawer'
import { RailNavProvider } from './railNav'
import { useNavRail, type StubHandle } from './useNavRail'
import './AppLayout.css'

function AppLayout() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigationType = useNavigationType()
  const navigate = useNavigate()
  const settingsOpen = searchParams.has('settings')

  const stubRef = useRef<StubHandle>(null)
  const headerRef = useRef<HTMLElement>(null)
  // The drawer covers the page and locks its scrolling; a swipe underneath it is not a gesture
  // the user can see the result of.
  const { trackRef, bay, dragging, navigateOnRail, railHandlers } = useNavRail(stubRef, !settingsOpen)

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

  // The bay revealed behind a travelling page starts where the header ends. Measured rather
  // than derived from the tokens: the strip's height is whatever its tallest control renders
  // at, and a guess that drifts two pixels floats the bay's sign under the header.
  useEffect(() => {
    const header = headerRef.current
    if (!header) return
    const observer = new ResizeObserver(([entry]) => {
      document.documentElement.style.setProperty('--header-h', `${entry.borderBoxSize[0].blockSize}px`)
    })
    observer.observe(header)
    return () => observer.disconnect()
  }, [])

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
      <div
        className={`app-shell${dragging ? ' is-dragging' : ''}`}
        inert={settingsOpen || undefined}
      >
        <Header ref={headerRef} settingsOpen={settingsOpen} stubRef={stubRef} onNavigate={navigateOnRail} />
        <div className="nav-rail" {...railHandlers}>
          {bay && (
            <div className="nav-rail-bay" data-side={bay.side} aria-hidden="true">
              <span className="nav-rail-sign">{bay.label}</span>
            </div>
          )}
          <div className="nav-rail-track" ref={trackRef}>
            <RailNavProvider value={navigateOnRail}>
              <Outlet />
            </RailNavProvider>
          </div>
        </div>
      </div>
      <SettingsDrawer open={settingsOpen} onClose={closeSettings} />
    </>
  )
}

export default AppLayout
