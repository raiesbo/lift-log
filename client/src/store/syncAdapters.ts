import { parseBodyweightLog, type BodyweightEntry } from '../lib/bodyweight'
import type { LocalBindings } from '../lib/sync'
import { isWeightUnit } from '../lib/units'
import { loadCustomExercises } from './customExerciseStore'
import { applyRemoteFavorites, currentFavorites, useFavoritesStore } from './favoritesStore'
import { useHistoryStore } from './historyStore'
import { usePlanStore } from './planStore'
import { applyRemoteBodyweight, applyRemoteUnit, unitChosen, useSettingsStore } from './settingsStore'
import { useWorkoutStore } from './workoutStore'

/**
 * What syncs is exactly what a backup file carries: the log, the bodyweight log, the unit and the
 * favorites. Theme, language and the rest timer are this device's own and stay on it.
 */
export const localBindings: LocalBindings = {
  bodyweight: {
    ids: () => useSettingsStore.getState().bodyweightLog.map((entry) => entry.date),
    read: (date) => useSettingsStore.getState().bodyweightLog.find((entry) => entry.date === date),
    parse: (date, data) => {
      const [entry] = parseBodyweightLog([data]) ?? []
      return entry?.date === date ? entry : undefined
    },
    apply: (changes) =>
      applyRemoteBodyweight(changes.map(({ id, data }) => ({ date: id, entry: data as BodyweightEntry | undefined }))),
  },
  pref: {
    ids: () => [
      ...(unitChosen() ? ['unit'] : []),
      ...(useFavoritesStore.getState().favorites.size > 0 ? ['favorites'] : []),
    ],
    read: (id) => {
      if (id === 'unit') return useSettingsStore.getState().unit
      if (id === 'favorites') return currentFavorites()
      return undefined
    },
    parse: (id, data) => {
      if (id === 'unit') return isWeightUnit(data) ? data : undefined
      if (id === 'favorites') return Array.isArray(data) && data.every((item) => typeof item === 'string') ? data : undefined
      return undefined
    },
    apply: (changes) => {
      for (const { id, data } of changes) {
        // A deleted unit leaves this device's choice alone; deleted favorites are none.
        if (id === 'unit' && isWeightUnit(data)) applyRemoteUnit(data)
        if (id === 'favorites') applyRemoteFavorites((data as string[] | undefined) ?? [])
      }
    },
  },
}

/**
 * Re-reads what changed underneath the stores. Only what has been loaded: a page never opened has
 * nothing on screen to correct, and reading it now would cost the launch for nothing.
 */
export async function refreshAfterRemoteChanges(): Promise<void> {
  await loadCustomExercises()
  const workout = useWorkoutStore.getState()
  const plan = usePlanStore.getState()
  const history = useHistoryStore.getState()
  await Promise.all([
    workout.todayLoaded ? workout.loadToday() : null,
    plan.loaded ? plan.loadPlan() : null,
    history.rangeStart !== null ? history.loadRecentActivity() : null,
    history.recordBoard !== null ? history.loadRecordBoard() : null,
    history.refreshDay(),
  ])
}
