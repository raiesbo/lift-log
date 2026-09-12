import type { MuscleGroup } from '../types/workout'
import type { DailyActivity } from './dailyActivity'
import { addDays } from './date'
import { MUSCLE_GROUP_LABELS } from './exerciseCatalog'

export interface MuscleVolumeWindow {
  id: string
  /** On the control, in the signage voice: short enough for two buttons on a 320px row. */
  label: string
  /** The same span in prose, for the empty state. */
  phrase: string
  days: number
}

/**
 * Both windows sit inside the six months `historyStore` loads up front, so switching one never
 * has to page more in — the split always answers from rows already in hand. Anything longer
 * would depend on how far the user had scrolled the calendar back, which is not a thing a
 * readout should depend on.
 */
export const MUSCLE_VOLUME_WINDOWS: MuscleVolumeWindow[] = [
  { id: '4w', label: '4 wks', phrase: '4 weeks', days: 28 },
  { id: '12w', label: '12 wks', phrase: '12 weeks', days: 84 },
]

/** The first date inside `window`, counting `today` as one of its days. */
export function windowStart(window: MuscleVolumeWindow, today: string): string {
  return addDays(today, -(window.days - 1))
}

const MUSCLE_GROUPS = Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[]

export interface MuscleVolumeSlice {
  muscleGroup: MuscleGroup
  label: string
  volume: number
  /** Of the window's attributed total, 0-1. Zero when nothing in the window carried load. */
  share: number
  /**
   * Whether any set in the window hit this group. Separates a group trained for no load — a
   * bodyweight session with no bodyweight configured — from one that was never trained at all.
   * They are the same zero and they mean opposite things.
   */
  trained: boolean
}

/**
 * Volume per muscle group over a window, heaviest first.
 *
 * **Every group is returned, trained or not.** The question this readout answers is "am I
 * under-training something", and a group that never appears cannot be under-trained on screen —
 * omitting the empty ones would hide exactly the rows that carry the answer. Untrained groups
 * sort to the bottom, where they read as a block rather than as gaps in a ranking.
 *
 * This is description, not a verdict: nothing here marks a share as too low or a group as
 * neglected. The split says what the log contains and leaves the reading to the lifter.
 */
export function muscleVolumeBreakdown(activities: DailyActivity[], since: string): MuscleVolumeSlice[] {
  const totals = new Map<MuscleGroup, number>()

  for (const activity of activities) {
    if (activity.date < since) continue
    for (const [muscleGroup, volume] of Object.entries(activity.volumeByMuscle) as [MuscleGroup, number][]) {
      totals.set(muscleGroup, (totals.get(muscleGroup) ?? 0) + volume)
    }
  }

  const total = [...totals.values()].reduce((sum, volume) => sum + volume, 0)

  return MUSCLE_GROUPS.map((muscleGroup) => ({
    muscleGroup,
    label: MUSCLE_GROUP_LABELS[muscleGroup],
    volume: totals.get(muscleGroup) ?? 0,
    share: total > 0 ? (totals.get(muscleGroup) ?? 0) / total : 0,
    trained: totals.has(muscleGroup),
  })).sort(
    (a, b) => b.volume - a.volume || Number(b.trained) - Number(a.trained) || a.label.localeCompare(b.label),
  )
}
