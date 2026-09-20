import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useT } from '../store/localeStore'
import { XIcon } from './icons'
import './SettingsDrawer.css'

const SettingsDrawerBody = lazy(() => import('./SettingsDrawerBody'))

interface SettingsDrawerProps {
  open: boolean
  onClose: () => void
}

function SettingsDrawer({ open, onClose }: SettingsDrawerProps) {
  const t = useT()
  const drawerRef = useRef<HTMLElement>(null)
  /*
   * Mounted on the first open and kept mounted from then on — the drawer takes 0.25s to slide
   * shut and has to be showing its contents the whole way out. `warmRoutes` has normally pulled
   * the chunk in on idle long before the gear is tapped, so the fallback is a frame that in
   * practice never renders; a placeholder there would be a flash, not a reassurance.
   */
  const [bodyMounted, setBodyMounted] = useState(false)
  if (open && !bodyMounted) setBodyMounted(true)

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
          <h2 id="settings-drawer-title">{t('settings.title')}</h2>
          <button type="button" className="icon-button is-framed" onClick={onClose} aria-label={t('settings.close')}>
            <XIcon size={18} strokeWidth={2} />
          </button>
        </header>

        <div className="settings-drawer-body">
          {bodyMounted && (
            <Suspense fallback={null}>
              <SettingsDrawerBody />
            </Suspense>
          )}
        </div>
      </aside>
    </>
  )
}

export default SettingsDrawer
