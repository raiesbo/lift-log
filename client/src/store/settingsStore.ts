import { create } from 'zustand'
import type { BackupSettings } from '../lib/backup'
import { latestBodyweight, parseBodyweightLog, withEntry, withoutEntry, type BodyweightEntry } from '../lib/bodyweight'
import { toISODate } from '../lib/date'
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
  const stored = localStorage.getItem(LEGACY_BODYWEIGHT_KEY)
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
  const stored = localStorage.getItem(BODYWEIGHT_LOG_KEY)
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
  try {
    localStorage.setItem(BODYWEIGHT_LOG_KEY, JSON.stringify(log))
    localStorage.removeItem(LEGACY_BODYWEIGHT_KEY)
  } catch {
    // Held in memory for this launch; the legacy key is still there to migrate from next time.
  }
  return log
}

function getInitialUnit(): WeightUnit {
  const stored = localStorage.getItem(UNIT_KEY)
  return isWeightUnit(stored) ? stored : 'kg'
}

function getInitialRest(): RestSeconds {
  const stored = localStorage.getItem(REST_KEY)
  if (stored === 'off') return null
  return REST_OPTIONS.find((option) => option !== null && String(option) === stored) ?? DEFAULT_REST
}

function writeBodyweightLog(log: BodyweightEntry[]): void {
  if (log.length === 0) localStorage.removeItem(BODYWEIGHT_LOG_KEY)
  else localStorage.setItem(BODYWEIGHT_LOG_KEY, JSON.stringify(log))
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
  logBodyweight: (entry: BodyweightEntry) => void
  removeBodyweight: (date: string) => void
  /** Which unit weights are *read* in. Never changes what is stored. */
  unit: WeightUnit
  setUnit: (unit: WeightUnit) => void
  /** How long the Log page's rest timer counts to, or null when it is off. A device preference, not backed up. */
  restSeconds: RestSeconds
  setRestSeconds: (seconds: RestSeconds) => void
}

const initialLog = getInitialBodyweightLog()

export const useSettingsStore = create<SettingsState>((set, get) => {
  function setLog(log: BodyweightEntry[]) {
    writeBodyweightLog(log)
    set({ bodyweightLog: log, bodyweight: latestBodyweight(log) })
  }

  return {
    bodyweightLog: initialLog,
    bodyweight: latestBodyweight(initialLog),
    logBodyweight: (entry) => {
      if (!Number.isFinite(entry.weight) || entry.weight <= 0) return
      setLog(withEntry(get().bodyweightLog, entry))
    },
    removeBodyweight: (date) => setLog(withoutEntry(get().bodyweightLog, date)),

    unit: getInitialUnit(),
    setUnit: (unit) => {
      localStorage.setItem(UNIT_KEY, unit)
      set({ unit })
    },

    restSeconds: getInitialRest(),
    setRestSeconds: (seconds) => {
      localStorage.setItem(REST_KEY, seconds === null ? 'off' : String(seconds))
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
 * as data loss. Both the file export and the sync upload go through this pair — there were two
 * hand-rolled copies of it, which is exactly how the unit would have shipped export-only.
 */
export function currentBackupSettings(): BackupSettings {
  const { bodyweight, bodyweightLog, unit } = useSettingsStore.getState()
  // `bodyweight` still rides along: it is all a build from before the log can read.
  return { bodyweight, bodyweightLog, unit }
}

export function applyBackupSettings(settings: BackupSettings | undefined): void {
  if (!settings) return
  // A file from before the log carries one undated value, which restores the way it was written:
  // as the bodyweight for the whole history.
  replaceBodyweightLog(
    settings.bodyweightLog ??
      (settings.bodyweight === null ? [] : [{ date: toISODate(new Date()), weight: settings.bodyweight }]),
  )
  // Absent means the file predates the setting; leave this device's own choice alone.
  if (settings.unit) useSettingsStore.getState().setUnit(settings.unit)
}
