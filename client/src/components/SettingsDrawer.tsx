import { useEffect } from 'react'
import BodyweightSetting from './BodyweightSetting'
import DataSettings from './DataSettings'
import ThemeSetting from './ThemeSetting'
import './SettingsDrawer.css'

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

interface SettingsDrawerProps {
  open: boolean
  onClose: () => void
}

function SettingsDrawer({ open, onClose }: SettingsDrawerProps) {
  useEffect(() => {
    if (!open) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    // Lock the page behind the drawer rather than letting it scroll under the overlay.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  return (
    <>
      <div
        className={`settings-backdrop${open ? ' is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`settings-drawer${open ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-drawer-title"
        inert={open ? undefined : true}
      >
        <header className="settings-drawer-head">
          <h2 id="settings-drawer-title">Settings</h2>
          <button type="button" className="settings-drawer-close" onClick={onClose} aria-label="Close settings">
            <CloseIcon />
          </button>
        </header>

        <div className="settings-drawer-body">
          <section>
            <h3>Bodyweight</h3>
            <BodyweightSetting />
          </section>

          <section>
            <h3>Appearance</h3>
            <ThemeSetting />
          </section>

          <section>
            <h3>Data</h3>
            <DataSettings />
          </section>
        </div>
      </aside>
    </>
  )
}

export default SettingsDrawer
