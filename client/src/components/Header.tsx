import { useCallback, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { RAIL_TABS, railMatchIndex } from '../lib/navRail'
import type { StubHandle } from '../layout/useNavRail'
import './Header.css'

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1.08-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1.08 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
    </svg>
  )
}

/* Long enough to be read as travel along the rule, short enough to beat the wall it precedes. */
const STUB_SETTLE_MS = 200
/* The stub's CSS width, which it is scaled down from. Mirrors `.nav-stub` in Header.css. */
const STUB_BASE = 100

interface HeaderProps {
  settingsOpen: boolean
  ref?: RefObject<HTMLElement | null>
  stubRef: RefObject<StubHandle | null>
  onNavigate: (to: string) => void
}

function Header({ settingsOpen, ref, stubRef, onNavigate }: HeaderProps) {
  const location = useLocation()
  const navRef = useRef<HTMLElement>(null)
  const stubElement = useRef<HTMLSpanElement>(null)
  const tabs = useRef<(HTMLAnchorElement | null)[]>([])
  /* The stub is placed, not animated, the first time: it belongs to the tab you loaded on. */
  const placed = useRef(false)

  const activeIndex = railMatchIndex(location.pathname)
  // Read by the imperative handle and the observer below, both of which outlive a render.
  const activeIndexRef = useRef(activeIndex)

  const metrics = useCallback((index: number) => {
    const tab = tabs.current[index]
    return tab ? { left: tab.offsetLeft, width: tab.offsetWidth } : null
  }, [])

  const place = useCallback((left: number, width: number, duration: number) => {
    const stub = stubElement.current
    if (!stub) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    stub.style.transitionDuration = reduced ? '0ms' : `${duration}ms`
    stub.style.transform = `translateX(${left}px) scaleX(${width / STUB_BASE})`
  }, [])

  /*
   * The tab you are arriving at lights up as you drag toward it, so the signage confirms the
   * destination before the room does. Written as a 0..1 blend rather than a colour, because
   * the two ends of the mix are theme tokens and only CSS knows what they currently are.
   */
  const light = useCallback((fromIndex: number, toIndex: number, t: number) => {
    const blend = fromIndex === toIndex ? 0 : t
    tabs.current.forEach((tab, index) => {
      if (!tab) return
      let value = index === activeIndexRef.current ? 1 : 0
      if (index === fromIndex) value = 1 - blend
      else if (index === toIndex) value = blend
      tab.style.setProperty('--tab-t', String(value))
    })
  }, [])

  const settle = useCallback(
    (duration: number) => {
      tabs.current.forEach((tab) => tab?.style.removeProperty('--tab-t'))
      const target = metrics(activeIndexRef.current)
      if (target) place(target.left, target.width, duration)
    },
    [metrics, place],
  )

  useLayoutEffect(() => {
    activeIndexRef.current = activeIndex
    settle(placed.current ? STUB_SETTLE_MS : 0)
    placed.current = true
  }, [activeIndex, settle])

  // Re-measure without animating: a breakpoint change or the condensed woff2 finally arriving
  // resizes every tab, and the stub has to still be the width of the one it marks.
  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const remeasure = () => settle(0)
    let first = true
    const observer = new ResizeObserver(() => {
      if (first) {
        first = false
        return
      }
      remeasure()
    })
    observer.observe(nav)
    void document.fonts?.ready.then(remeasure).catch(() => {})
    return () => observer.disconnect()
  }, [settle])

  useImperativeHandle(
    stubRef,
    () => ({
      trackStub(fromIndex, toIndex, t) {
        const from = metrics(fromIndex)
        const to = metrics(toIndex)
        if (!from || !to) return
        place(from.left + (to.left - from.left) * t, from.width + (to.width - from.width) * t, 0)
        light(fromIndex, toIndex, t)
      },
      travelStub(toIndex, duration) {
        const target = metrics(toIndex)
        if (!target) return
        place(target.left, target.width, duration)
        light(activeIndexRef.current, toIndex, 1)
      },
      releaseStub() {
        settle(STUB_SETTLE_MS)
      },
    }),
    [light, metrics, place, settle],
  )

  return (
    <header className="app-header" ref={ref}>
      <div className="app-header-brand">
        <img src="/logo.svg" alt="" width="24" height="24" />
        <span>Lift Log</span>
      </div>
      <nav className="app-header-nav" ref={navRef}>
        {RAIL_TABS.map((tab, index) => (
          <NavLink
            key={tab.path}
            to={tab.path}
            end={tab.path === '/'}
            ref={(element) => {
              tabs.current[index] = element
            }}
            className={({ isActive }) => (isActive ? 'is-active' : '')}
            onClick={(event) => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return
              }
              event.preventDefault()
              onNavigate(tab.path)
            }}
          >
            {tab.label}
          </NavLink>
        ))}
        {/* One strip of tape that runs along the rule, not four that switch on and off. */}
        <span className="nav-stub" ref={stubElement} aria-hidden="true" />
      </nav>
      {/* Pathname is explicit so the drawer opens over whatever page you're on. */}
      <Link
        to={{ pathname: location.pathname, search: '?settings' }}
        aria-label="Settings"
        aria-expanded={settingsOpen}
        data-settings-trigger
        className={`icon-button is-framed${settingsOpen ? ' is-active' : ''}`}
      >
        <GearIcon />
      </Link>
    </header>
  )
}

export default Header
