import { useRef, useState } from 'react'
import { backupFilename, BackupError, clearAllData, createBackup, parseBackup, restoreBackup } from '../lib/backup'
import type { MessageKey, TParams } from '../lib/i18n'
import { useT } from '../store/localeStore'
import { applyBackupFavorites, currentFavorites } from '../store/favoritesStore'
import { applyBackupSettings, currentBackupSettings } from '../store/settingsStore'
import './DataSettings.css'

/** The key rather than the sentence, so a status already on screen follows a language change. */
type Status =
  | { kind: 'idle' }
  | { kind: 'error'; messageKey: MessageKey; params?: TParams }
  | { kind: 'done'; messageKey: MessageKey; params?: TParams }

/** Which destructive action is one tap away from running. */
type Armed = 'none' | 'import' | 'clear'

function DataSettings() {
  const t = useT()
  const fileInput = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [armed, setArmed] = useState<Armed>('none')

  async function handleExport() {
    setArmed('none')
    try {
      const backup = await createBackup(currentBackupSettings(), currentFavorites())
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
        messageKey: 'data.exported',
        params: {
          workouts: backup.workouts.length,
          sets: backup.sets.length,
          routines: backup.routines.length,
          favorites: backup.favorites?.length ?? 0,
        },
      })
    } catch {
      setStatus({ kind: 'error', messageKey: 'data.exportFailed' })
    }
  }

  async function handleFile(file: File) {
    try {
      const backup = parseBackup(await file.text())
      await restoreBackup(backup)
      /*
       * Past the point of no return: the tables have been replaced. A preference write that fails
       * here — a full quota, a blocked store — must not report "import failed" over a log that
       * *was* restored, and must not skip the reload three stores are waiting for.
       */
      try {
        // Older backups carry no settings; leave the current ones alone rather than clearing them.
        applyBackupSettings(backup.settings)
        applyBackupFavorites(backup.favorites)
      } catch {
        // The log is what the file was for; the preferences are recoverable by hand.
      }
      // Three stores cache this data; a reload is the honest way to get them all back in sync.
      window.location.reload()
    } catch (error) {
      // `BackupError` names which check refused the file; anything else gets the generic line.
      setStatus({
        kind: 'error',
        messageKey: error instanceof BackupError ? error.messageKey : 'data.importFailed',
      })
    }
  }

  async function handleClear() {
    try {
      await clearAllData()
      window.location.reload()
    } catch {
      setStatus({ kind: 'error', messageKey: 'data.clearFailed' })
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
          {t('data.exportBackup')}
        </button>

        {armed === 'import' ? (
          <span className="data-confirm hazard-zone">
            <button type="button" className="btn is-danger" onClick={() => fileInput.current?.click()}>
              {t('data.chooseAndReplace')}
            </button>
            <button type="button" className="btn is-quiet" onClick={() => setArmed('none')}>
              {t('data.cancel')}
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
            {t('data.importBackup')}
          </button>
        )}

        {armed === 'clear' ? (
          <span className="data-confirm hazard-zone">
            <button type="button" className="btn is-danger" onClick={handleClear}>
              {t('data.deleteEverything')}
            </button>
            <button type="button" className="btn is-quiet" onClick={() => setArmed('none')}>
              {t('data.cancel')}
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
            {t('data.clearAll')}
          </button>
        )}
      </div>

      {/* An export or a failed import otherwise reports itself only in pixels. */}
      <div aria-live="polite">
        {armed === 'import' && status.kind !== 'error' && (
          <p className="setting-hint is-warning">{t('data.importWarning')}</p>
        )}
        {armed === 'clear' && (
          <p className="setting-hint is-warning">{t('data.clearWarning')}</p>
        )}
        {armed === 'none' && status.kind === 'idle' && (
          <p className="setting-hint">{t('data.hint')}</p>
        )}
        {status.kind === 'error' && <p className="setting-hint is-error">{t(status.messageKey, status.params)}</p>}
        {status.kind === 'done' && <p className="setting-hint">{t(status.messageKey, status.params)}</p>}
      </div>
    </div>
  )
}

export default DataSettings
