import type { MuscleGroup } from '../types/workout'
import type { DailyActivity } from './dailyActivity'
import { addDays } from './date'
import { MUSCLE_GROUPS } from './exerciseCatalog'

/** The id names the window's two catalog keys — `history.window.4w` on the control, in the
 *  signage voice, and `history.window.4w.phrase` for the empty state's prose. */
export interface MuscleVolumeWindow {
  id: '4w' | '12w'
  days: number
}

/**
 * Both windows sit inside the six months `historyStore` loads up front, so the split always
 * answers from rows already in hand. A longer one would depend on how far the calendar had been
 * scrolled back, which is not a thing a readout should depend on.
 */
export const MUSCLE_VOLUME_WINDOWS: MuscleVolumeWindow[] = [
  { id: '4w', days: 28 },
  { id: '12w', days: 84 },
]

/** The first date inside `window`, counting `today` as one of its days. */
export function windowStart(window: MuscleVolumeWindow, today: string): string {
  return addDays(today, -(window.days - 1))
}

/** No `label`: naming a muscle group is locale-dependent, and a pure module is the wrong place
 *  to hold a translated string. `MuscleSplit` names `muscleGroup` at render. */
export interface MuscleVolumeSlice {
  muscleGroup: MuscleGroup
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
export function muscleVolumeBreakdown(
  activities: DailyActivity[],
  since: string,
  /**
   * How to name a group, used **only** to break a tie between two groups of equal volume. The
   * default orders by id, which is stable but English-shaped; the caller passes its translated
   * labeller so an alphabetical tiebreak happens in the language being read.
   */
  labelOf: (muscleGroup: MuscleGroup) => string = (muscleGroup) => muscleGroup,
): MuscleVolumeSlice[] {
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
    volume: totals.get(muscleGroup) ?? 0,
    share: total > 0 ? (totals.get(muscleGroup) ?? 0) / total : 0,
    trained: totals.has(muscleGroup),
  })).sort(
    (a, b) =>
      b.volume - a.volume ||
      Number(b.trained) - Number(a.trained) ||
      labelOf(a.muscleGroup).localeCompare(labelOf(b.muscleGroup)),
  )
}
