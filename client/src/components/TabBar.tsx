import { NavLink } from 'react-router'
import type { MessageKey } from '../lib/i18n'
import { useT } from '../store/localeStore'
import { BarChartIcon, CalendarIcon, DumbbellIcon, SquarePlusIcon } from './icons'
import './TabBar.css'

const TABS: { to: string; label: MessageKey; Icon: typeof SquarePlusIcon }[] = [
  { to: '/', label: 'nav.log', Icon: SquarePlusIcon },
  { to: '/plan', label: 'nav.plan', Icon: CalendarIcon },
  { to: '/exercises', label: 'nav.exercises', Icon: DumbbellIcon },
  { to: '/history', label: 'nav.history', Icon: BarChartIcon },
]

/*
 * The app's navigation, floating at the bottom where a thumb reaches it one-handed. NavLink sets
 * `aria-current="page"` on the active tab, and the stylesheet keys off that rather than a class.
 */
function TabBar() {
  const t = useT()

  return (
    <nav className="tab-bar glass">
      {TABS.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} end={to === '/'} className="tab-bar-link">
          <Icon size={22} strokeWidth={1.8} />
          <span className="tab-bar-label">{t(label)}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default TabBar
