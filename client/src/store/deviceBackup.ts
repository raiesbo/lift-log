import { createBackup, restoreBackup, type Backup } from '../lib/backup'
import { applyBackupFavorites, currentFavorites } from './favoritesStore'
import { applyBackupSettings, currentBackupSettings } from './settingsStore'

/*
 * The two halves of "a backup is the whole device", shared by the file export and the sync
 * upload. A preference added to one half and forgotten in the other reads as data loss, and while
 * each path assembled its own copy of both halves that was one missed call away.
 */

/** The log with the preferences that travel with it. */
export function snapshotDevice(): Promise<Backup> {
  return createBackup(currentBackupSettings(), currentFavorites())
}

/** Replaces the log and the preferences it carries, then reloads. Rejects, changing nothing, when the log cannot be written. */
export async function restoreDevice(backup: Backup): Promise<void> {
  await restoreBackup(backup)
  /*
   * Past the point of no return: the tables have been replaced. A preference write that fails
   * here — a full quota, a blocked store — must not report a failed restore over a log that *was*
   * restored, and must not skip the reload the stores are waiting for.
   */
  try {
    applyBackupSettings(backup.settings)
    applyBackupFavorites(backup.favorites)
  } catch {
    // The log is what the backup was for; the preferences are recoverable by hand.
  }
  // Three stores cache this data; a reload is the honest way to get them all back in sync.
  window.location.reload()
}
