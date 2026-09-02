import { useRef, useState } from 'react'
import { backupFilename, clearAllData, createBackup, parseBackup, restoreBackup } from '../lib/backup'
import { useSettingsStore } from '../store/settingsStore'
import './DataSettings.css'

type Status = { kind: 'idle' } | { kind: 'error'; message: string } | { kind: 'done'; message: string }

/** Which destructive action is one tap away from running. */
type Armed = 'none' | 'import' | 'clear'

function DataSettings() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [armed, setArmed] = useState<Armed>('none')

  async function handleExport() {
    setArmed('none')
    try {
      const backup = await createBackup({ bodyweight: useSettingsStore.getState().bodyweight })
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = backupFilename()
      // The anchor has to be in the document for the download to fire in some browsers, and the
      // blob URL has to outlive this task — revoking synchronously can cancel the download.
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      setTimeout(() => URL.revokeObjectURL(url), 0)
      setStatus({
        kind: 'done',
        message: `Exported ${backup.workouts.length} workouts, ${backup.sets.length} sets and ${backup.routines.length} routines.`,
      })
    } catch {
      setStatus({ kind: 'error', message: "Couldn't create the export." })
    }
  }

  async function handleFile(file: File) {
    try {
      const backup = parseBackup(await file.text())
      await restoreBackup(backup)
      // Older backups carry no settings; leave the current ones alone rather than clearing them.
      if (backup.settings) useSettingsStore.getState().setBodyweight(backup.settings.bodyweight)
      // Three stores cache this data; a reload is the honest way to get them all back in sync.
      window.location.reload()
    } catch (error) {
      setStatus({ kind: 'error', message: error instanceof Error ? error.message : 'Import failed.' })
    }
  }

  async function handleClear() {
    try {
      await clearAllData()
      window.location.reload()
    } catch {
      setStatus({ kind: 'error', message: "Couldn't clear your data." })
    }
  }

  return (
    <div className="data-settings">
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Reset so picking the same file twice still fires a change event.
          event.target.value = ''
          if (file) handleFile(file)
        }}
      />

      <div className="data-actions">
        <button type="button" className="btn" onClick={handleExport}>
          Export backup
        </button>

        {armed === 'import' ? (
          <span className="data-confirm hazard-zone">
            <button type="button" className="btn is-danger" onClick={() => fileInput.current?.click()}>
              Choose file &amp; replace
            </button>
            <button type="button" className="btn is-quiet" onClick={() => setArmed('none')}>
              Cancel
            </button>
          </span>
        ) : (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setStatus({ kind: 'idle' })
              setArmed('import')
            }}
          >
            Import backup
          </button>
        )}

        {armed === 'clear' ? (
          <span className="data-confirm hazard-zone">
            <button type="button" className="btn is-danger" onClick={handleClear}>
              Delete everything
            </button>
            <button type="button" className="btn is-quiet" onClick={() => setArmed('none')}>
              Cancel
            </button>
          </span>
        ) : (
          <button
            type="button"
            className="btn is-danger-quiet"
            onClick={() => {
              setStatus({ kind: 'idle' })
              setArmed('clear')
            }}
          >
            Clear all data
          </button>
        )}
      </div>

      {/* An export or a failed import otherwise reports itself only in pixels. */}
      <div aria-live="polite">
        {armed === 'import' && status.kind !== 'error' && (
          <p className="setting-hint is-warning">Importing replaces everything currently logged. Export first if unsure.</p>
        )}
        {armed === 'clear' && (
          <p className="setting-hint is-warning">This permanently deletes every workout and set on this device.</p>
        )}
        {armed === 'none' && status.kind === 'idle' && (
          <p className="setting-hint">
            Your log lives only in this browser — there&apos;s no server copy. Export now and then to keep a backup.
          </p>
        )}
        {status.kind === 'error' && <p className="setting-hint is-error">{status.message}</p>}
        {status.kind === 'done' && <p className="setting-hint">{status.message}</p>}
      </div>
    </div>
  )
}

export default DataSettings
