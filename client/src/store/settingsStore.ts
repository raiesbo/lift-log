import { create } from 'zustand'
import type { BackupSettings } from '../lib/backup'
import { latestBodyweight, parseBodyweightLog, withEntry, withoutEntry, type BodyweightEntry } from '../lib/bodyweight'
import { toISODate } from '../lib/date'
import { readPref, writePref } from '../lib/prefs'
import { trackLocalChange } from '../lib/sync'
import { isWeightUnit, type WeightUnit } from '../lib/units'

/** The single undated value the log replaced. Read once, to migrate, and then removed. */
const LEGACY_BODYWEIGHT_KEY = 'lift-log:bodyweight'
const BODYWEIGHT_LOG_KEY = 'lift-log:bodyweight-log'
const UNIT_KEY = 'lift-log:unit'
const REST_KEY = 'lift-log:rest-seconds'

/** The rest lengths on offer. `null` is off: no timer starts when a set is logged. */
export const REST_OPTIONS = [null, 60, 90, 120, 180] as const
export type RestSeconds = (typeof REST_OPTIONS)[number]
const DEFAULT_REST: RestSeconds = 90

function readLegacyBodyweight(): number | null {
  const stored = readPref(LEGACY_BODYWEIGHT_KEY)
  if (stored === null) return null
  const parsed = Number(stored)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

/**
 * The single setting becomes the log's first entry, dated today. `bodyweightOn` reads the first
 * entry for every day before it, so every past set computes to exactly the volume it did under the
 * setting — the migration changes no number anywhere in the app. The new key is written before the
 * old one is removed, so a failed write leaves the setting to migrate again next launch.
 */
function getInitialBodyweightLog(): BodyweightEntry[] {
  const stored = readPref(BODYWEIGHT_LOG_KEY)
  if (stored !== null) {
    try {
      return parseBodyweightLog(JSON.parse(stored)) ?? []
    } catch {
      return []
    }
  }

  const legacy = readLegacyBodyweight()
  if (legacy === null) return []
  const log = [{ date: toISODate(new Date()), weight: legacy }]
  // Refused, it is held in memory for this launch and the legacy key is still there to migrate from next time.
  if (writePref(BODYWEIGHT_LOG_KEY, JSON.stringify(log))) writePref(LEGACY_BODYWEIGHT_KEY, null)
  return log
}

function getInitialUnit(): WeightUnit {
  const stored = readPref(UNIT_KEY)
  return isWeightUnit(stored) ? stored : 'kg'
}

function getInitialRest(): RestSeconds {
  const stored = readPref(REST_KEY)
  if (stored === 'off') return null
  return REST_OPTIONS.find((option) => option !== null && String(option) === stored) ?? DEFAULT_REST
}

function writeBodyweightLog(log: BodyweightEntry[]): boolean {
  return writePref(BODYWEIGHT_LOG_KEY, log.length === 0 ? null : JSON.stringify(log))
}

interface SettingsState {
  /**
   * Weigh-ins, ascending by date, one per day, in kilograms. Here rather than in Dexie for the
   * reasons favorites are in `localStorage`: a short flat list with nothing relational about it,
   * and every analytic reads it synchronously at compute time through `getState()`.
   */
  bodyweightLog: BodyweightEntry[]
  /** The latest weigh-in, or null with none — what "your bodyweight" means today. Derived, kept in step by every write. */
  bodyweight: number | null
  /**
   * Both report whether the log changed. A weigh-in is something the lifter typed, so a refused
   * write leaves the log as it was for the form to say so, rather than holding it in memory until
   * a reload silently drops it.
   */
  logBodyweight: (entry: BodyweightEntry) => boolean
  removeBodyweight: (date: string) => boolean
  /** Which unit weights are *read* in. Never changes what is stored. */
  unit: WeightUnit
  setUnit: (unit: WeightUnit) => void
  /** How long the Log page's rest timer counts to, or null when it is off. A device preference, not backed up. */
  restSeconds: RestSeconds
  setRestSeconds: (seconds: RestSeconds) => void
}

const initialLog = getInitialBodyweightLog()

export const useSettingsStore = create<SettingsState>((set, get) => {
  function setLog(log: BodyweightEntry[]): boolean {
    if (!writeBodyweightLog(log)) return false
    set({ bodyweightLog: log, bodyweight: latestBodyweight(log) })
    return true
  }

  return {
    bodyweightLog: initialLog,
    bodyweight: latestBodyweight(initialLog),
    logBodyweight: (entry) => {
      if (!Number.isFinite(entry.weight) || entry.weight <= 0) return false
      if (!setLog(withEntry(get().bodyweightLog, entry))) return false
      void trackLocalChange('bodyweight', entry.date)
      return true
    },
    removeBodyweight: (date) => {
      if (!setLog(withoutEntry(get().bodyweightLog, date))) return false
      void trackLocalChange('bodyweight', date)
      return true
    },

    // The two display preferences apply for this launch even when the write is refused, like the
    // rest timer: a toggle that does nothing is worse than one a reload forgets.
    unit: getInitialUnit(),
    setUnit: (unit) => {
      writePref(UNIT_KEY, unit)
      set({ unit })
      void trackLocalChange('pref', 'unit')
    },

    restSeconds: getInitialRest(),
    setRestSeconds: (seconds) => {
      writePref(REST_KEY, seconds === null ? 'off' : String(seconds))
      set({ restSeconds: seconds })
    },
  }
})

function replaceBodyweightLog(log: BodyweightEntry[]): void {
  writeBodyweightLog(log)
  useSettingsStore.setState({ bodyweightLog: log, bodyweight: latestBodyweight(log) })
}

/*
 * The two halves of "settings travel with the log". They live here rather than in `lib/backup.ts`
 * because that module deliberately knows nothing about stores, and they live *together* because
 * the failure mode is asymmetry: a field added to the export and forgotten in the restore reads
 * as data loss. The file export and import both go through this pair — there were two hand-rolled
 * copies of it, which is exactly how the unit would have shipped export-only.
 */
export function currentBackupSettings(): BackupSettings {
  const { bodyweight, bodyweightLog, unit } = useSettingsStore.getState()
  // `bodyweight` still rides along: it is all a build from before the log can read.
  return { bodyweight, bodyweightLog, unit }
}

/** Resolves once the changes are queued to sync, which a caller about to reload has to wait for. */
export async function applyBackupSettings(settings: BackupSettings | undefined): Promise<void> {
  if (!settings) return
  // A file from before the log carries one undated value, which restores the way it was written:
  // as the bodyweight for the whole history.
  const previous = useSettingsStore.getState().bodyweightLog
  const log =
    settings.bodyweightLog ??
    (settings.bodyweight === null ? [] : [{ date: toISODate(new Date()), weight: settings.bodyweight }])
  replaceBodyweightLog(log)
  const dates = new Set([...previous, ...log].map((entry) => entry.date))
  const queued = [...dates].map((date) => trackLocalChange('bodyweight', date))
  // Absent means the file predates the setting; leave this device's own choice alone.
  if (settings.unit) {
    applyRemoteUnit(settings.unit)
    queued.push(trackLocalChange('pref', 'unit'))
  }
  await Promise.all(queued)
}

/** Whether the lifter ever picked a unit, as opposed to reading in the default. Only a choice is worth syncing. */
export function unitChosen(): boolean {
  return isWeightUnit(readPref(UNIT_KEY))
}

/** Writes weigh-ins without queueing them to sync — for changes that came from the server. */
export function applyRemoteBodyweight(changes: { date: string; entry: BodyweightEntry | undefined }[]): void {
  let log = useSettingsStore.getState().bodyweightLog
  for (const { date, entry } of changes) log = entry ? withEntry(log, entry) : withoutEntry(log, date)
  replaceBodyweightLog(log)
}

/** Writes the unit without queueing it to sync — for a change that came from the server. */
export function applyRemoteUnit(unit: WeightUnit): void {
  writePref(UNIT_KEY, unit)
  useSettingsStore.setState({ unit })
}
