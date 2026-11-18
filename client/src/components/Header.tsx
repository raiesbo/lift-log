import { Link, useLocation } from 'react-router'
import brandMark from '../assets/brand/mark.svg?raw'
import { useT } from '../store/localeStore'
import { GearIcon } from './icons'
import './Header.css'

interface HeaderProps {
  settingsOpen: boolean
}

/* The top bar: the brand home link and the settings button. Navigation lives in `TabBar`, at the thumb. */
function Header({ settingsOpen }: HeaderProps) {
  const location = useLocation()
  const t = useT()

  return (
    <header className="app-header">
      <Link to="/" className="app-header-brand">
        {/* Inlined for the reason the exercise drawings are: an `<img>` is an isolated document
            where `currentColor` cannot resolve, and inlining keeps it in the precached bundle. */}
        <span className="app-header-mark" aria-hidden="true" dangerouslySetInnerHTML={{ __html: brandMark }} />
        {t('app.brandLabel')}
      </Link>
      {/* Pathname is explicit so the drawer opens over whatever page you're on. */}
      <Link
        to={{ pathname: location.pathname, search: '?settings' }}
        aria-label={t('app.settings')}
        aria-expanded={settingsOpen}
        data-settings-trigger
        className="icon-button is-framed"
      >
        <GearIcon />
      </Link>
    </header>
  )
}

export default Header
