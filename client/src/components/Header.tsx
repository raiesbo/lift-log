import { Link, NavLink, useLocation } from 'react-router'
import brandMark from '../assets/brand/mark.svg?raw'
import { useT } from '../store/localeStore'
import { GearIcon } from './icons'
import './Header.css'

interface HeaderProps {
  settingsOpen: boolean
}

function Header({ settingsOpen }: HeaderProps) {
  const location = useLocation()
  const t = useT()

  return (
    <header className="app-header">
      {/* The label is spelled out because the wordmark beside it is `display: none` under 460px,
          which would otherwise leave this link unnamed on the device the app is built for. */}
      <Link to="/" className="app-header-brand" aria-label={t('app.brandLabel')}>
        {/* Inlined for the reason the exercise drawings are: an `<img>` is an isolated document
            where `currentColor` cannot resolve, and inlining keeps it in the JS bundle, which is
            what workbox precaches. */}
        <span className="app-header-mark" aria-hidden="true" dangerouslySetInnerHTML={{ __html: brandMark }} />
        <span className="app-header-word">{t('app.brandLabel')}</span>
      </Link>
      <nav className="app-header-nav">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'is-active' : '')}>
          {t('nav.log')}
        </NavLink>
        <NavLink to="/plan" className={({ isActive }) => (isActive ? 'is-active' : '')}>
          {t('nav.plan')}
        </NavLink>
        <NavLink to="/exercises" className={({ isActive }) => (isActive ? 'is-active' : '')}>
          {t('nav.exercises')}
        </NavLink>
        <NavLink to="/history" className={({ isActive }) => (isActive ? 'is-active' : '')}>
          {t('nav.history')}
        </NavLink>
      </nav>
      {/* Pathname is explicit so the drawer opens over whatever page you're on. */}
      <Link
        to={{ pathname: location.pathname, search: '?settings' }}
        aria-label={t('app.settings')}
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
