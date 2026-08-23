import ThemeToggle from './ThemeToggle'
import './Header.css'

function Header() {
  return (
    <header className="app-header">
      <div className="app-header-brand">
        <img src="/logo.svg" alt="" width="24" height="24" />
        <span>Lift Log</span>
      </div>
      <ThemeToggle />
    </header>
  )
}

export default Header
