import { Link, NavLink, useLocation } from 'react-router'
import brandMark from '../assets/brand/mark.svg?raw'
import './Header.css'

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1.08-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1.08 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
    </svg>
  )
}

interface HeaderProps {
  settingsOpen: boolean
}

function Header({ settingsOpen }: HeaderProps) {
  const location = useLocation()

  return (
    <header className="app-header">
      {/*
        * The mark is the way home, as it is everywhere else — and home here is the log. The label
        * is spelled out because the wordmark beside it is display:none under 460px, which would
        * otherwise leave this link unnamed on exactly the device the app is built for.
        */}
      <Link to="/" className="app-header-brand" aria-label="Lift Log">
        {/*
          * Inlined rather than pointed at with an image tag, for the reason the exercise drawings
          * are: an image element is an isolated document where `currentColor` cannot resolve, so
          * the mark would need a second asset to be right in both themes. Inlining also keeps it
          * in the JS bundle, which is what workbox precaches — `public/` is a separate request.
          */}
        <span className="app-header-mark" aria-hidden="true" dangerouslySetInnerHTML={{ __html: brandMark }} />
        <span className="app-header-word">Lift Log</span>
      </Link>
      <nav className="app-header-nav">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'is-active' : '')}>
          Log
        </NavLink>
        <NavLink to="/plan" className={({ isActive }) => (isActive ? 'is-active' : '')}>
          Plan
        </NavLink>
        <NavLink to="/exercises" className={({ isActive }) => (isActive ? 'is-active' : '')}>
          Exercises
        </NavLink>
        <NavLink to="/history" className={({ isActive }) => (isActive ? 'is-active' : '')}>
          History
        </NavLink>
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
