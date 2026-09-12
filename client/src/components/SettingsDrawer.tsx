import { useEffect, useRef } from 'react'
import { syncConfigured } from '../lib/api'
import { useSettingsStore } from '../store/settingsStore'
import BodyweightSetting from './BodyweightSetting'
import DataSettings from './DataSettings'
import SyncSettings from './SyncSettings'
import ThemeSetting from './ThemeSetting'
import UnitSetting from './UnitSetting'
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
  const drawerRef = useRef<HTMLElement>(null)
  const unit = useSettingsStore((state) => state.unit)

  useEffect(() => {
    if (!open) return

    // Move focus into the dialog. `inert` on the shell blurs the gear to <body>, which leaves
    // screen readers outside the dialog and Tab restarting from the top of the document.
    drawerRef.current?.focus()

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
        ref={drawerRef}
        tabIndex={-1}
        className={`settings-drawer${open ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-drawer-title"
        inert={open ? undefined : true}
      >
        <header className="settings-drawer-head">
          <h2 id="settings-drawer-title">Settings</h2>
          <button type="button" className="icon-button is-framed" onClick={onClose} aria-label="Close settings">
            <CloseIcon />
          </button>
        </header>

        <div className="settings-drawer-body">
          <section>
            <h3>Units</h3>
            <UnitSetting />
          </section>

          <section>
            <h3>Bodyweight</h3>
            {/* Keyed on the unit so a toggle re-seeds the field by remounting rather than by
                writing state from an effect. */}
            <BodyweightSetting key={unit} />
          </section>

          <section>
            <h3>Appearance</h3>
            <ThemeSetting />
          </section>

          {syncConfigured() && (
            <section>
              <h3>Account</h3>
              <SyncSettings />
            </section>
          )}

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
