import { Link, NavLink, useLocation } from 'react-router'
import brandMark from '../assets/brand/mark.svg?raw'
import { GearIcon } from './icons'
import './Header.css'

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
