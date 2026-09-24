import { isValidISODate } from './date'

/** One weigh-in: kilograms, like every stored weight, against the calendar day it was taken. */
export interface BodyweightEntry {
  date: string
  weight: number
}

/**
 * The bodyweight a set on `date` was lifted at: the latest weigh-in on or before that day.
 *
 * **A day before the first weigh-in reads the first one**, not nothing. The log began as a single
 * undated setting applied to all of history, and a lifter who starts weighing in today has trained
 * for years before it; the earliest known figure is a better answer for those years than zero, and
 * it is exactly what the single setting already told them. `log` is sorted ascending by date.
 */
export function bodyweightOn(log: readonly BodyweightEntry[], date: string): number | null {
  if (log.length === 0) return null
  let found = log[0].weight
  for (const entry of log) {
    if (entry.date > date) break
    found = entry.weight
  }
  return found
}

export function latestBodyweight(log: readonly BodyweightEntry[]): number | null {
  return log.length === 0 ? null : log[log.length - 1].weight
}

/** One weigh-in per day: logging a day that already has one corrects it. */
export function withEntry(log: readonly BodyweightEntry[], entry: BodyweightEntry): BodyweightEntry[] {
  return [...log.filter((existing) => existing.date !== entry.date), entry].sort((a, b) =>
    a.date.localeCompare(b.date),
  )
}

export function withoutEntry(log: readonly BodyweightEntry[], date: string): BodyweightEntry[] {
  return log.filter((entry) => entry.date !== date)
}

function isEntry(value: unknown): value is BodyweightEntry {
  if (typeof value !== 'object' || value === null) return false
  const { date, weight } = value as Record<string, unknown>
  return (
    typeof date === 'string' && isValidISODate(date) && typeof weight === 'number' && Number.isFinite(weight) && weight > 0
  )
}

/**
 * A log read from somewhere this build does not control — a backup file, a hand-edited store.
 * Unusable entries are dropped rather than refusing the whole log, the way `parseSettings` treats
 * a bad bodyweight, and a repeated date keeps its last entry so the one-per-day rule holds.
 * `null` when the value is not a list at all.
 */
export function parseBodyweightLog(value: unknown): BodyweightEntry[] | null {
  if (!Array.isArray(value)) return null
  const byDate = new Map<string, number>()
  for (const entry of value.filter(isEntry)) byDate.set(entry.date, entry.weight)
  return [...byDate].map(([date, weight]) => ({ date, weight })).sort((a, b) => a.date.localeCompare(b.date))
}
