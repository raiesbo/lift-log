import { NavLink } from 'react-router'
import ThemeToggle from './ThemeToggle'
import './Header.css'

function Header() {
  return (
    <header className="app-header">
      <div className="app-header-brand">
        <img src="/logo.svg" alt="" width="24" height="24" />
        <span>Lift Log</span>
      </div>
      <nav className="app-header-nav">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'is-active' : '')}>
          Log
        </NavLink>
        <NavLink to="/history" className={({ isActive }) => (isActive ? 'is-active' : '')}>
          History
        </NavLink>
      </nav>
      <ThemeToggle />
    </header>
  )
}

export default Header
