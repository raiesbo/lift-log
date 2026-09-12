import { create } from 'zustand'
import type { BackupSettings } from '../lib/backup'
import { isWeightUnit, type WeightUnit } from '../lib/units'

const BODYWEIGHT_KEY = 'lift-log:bodyweight'
const UNIT_KEY = 'lift-log:unit'

export function getInitialBodyweight(): number | null {
  const stored = localStorage.getItem(BODYWEIGHT_KEY)
  if (stored === null) return null

  const parsed = Number(stored)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

export function getInitialUnit(): WeightUnit {
  const stored = localStorage.getItem(UNIT_KEY)
  return isWeightUnit(stored) ? stored : 'kg'
}

interface SettingsState {
  /** The user's bodyweight in kilograms, or null when not configured yet. Stored in kg whatever
   *  `unit` says, like every other weight — see `lib/units.ts`. */
  bodyweight: number | null
  setBodyweight: (kg: number | null) => void
  /** Which unit weights are *read* in. Never changes what is stored. */
  unit: WeightUnit
  setUnit: (unit: WeightUnit) => void
}

export const useSettingsStore = create<SettingsState>((set) => ({
  bodyweight: getInitialBodyweight(),
  setBodyweight: (kg) => {
    const next = kg !== null && Number.isFinite(kg) && kg > 0 ? kg : null
    if (next === null) localStorage.removeItem(BODYWEIGHT_KEY)
    else localStorage.setItem(BODYWEIGHT_KEY, String(next))
    set({ bodyweight: next })
  },

  unit: getInitialUnit(),
  setUnit: (unit) => {
    localStorage.setItem(UNIT_KEY, unit)
    set({ unit })
  },
}))

/*
 * The two halves of "settings travel with the log". They live here rather than in `lib/backup.ts`
 * because that module deliberately knows nothing about stores, and they live *together* because
 * the failure mode is asymmetry: a field added to the export and forgotten in the restore reads
 * as data loss. Both the file export and the sync upload go through this pair — there were two
 * hand-rolled copies of it, which is exactly how the unit would have shipped export-only.
 */
export function currentBackupSettings(): BackupSettings {
  const { bodyweight, unit } = useSettingsStore.getState()
  return { bodyweight, unit }
}

export function applyBackupSettings(settings: BackupSettings | undefined): void {
  if (!settings) return
  const store = useSettingsStore.getState()
  store.setBodyweight(settings.bodyweight)
  // Absent means the file predates the setting; leave this device's own choice alone.
  if (settings.unit) store.setUnit(settings.unit)
}
