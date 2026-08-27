import { create } from 'zustand'
import { db } from '../db'
import { addDays, addMonths, toISODate } from '../lib/date'
import { computeDailyActivity, type DailyActivity } from '../lib/dailyActivity'
import { groupSetsByExercise, type ExerciseGroup } from '../lib/groupSets'
import { isBodyweightExercise } from '../lib/exerciseCatalog'
import { progressSeries, type ProgressMetric, type ProgressPoint } from '../lib/trends'
import type { Workout } from '../types/workout'
import { useSettingsStore } from './settingsStore'

const INITIAL_MONTHS = 6
const LOAD_MORE_MONTHS = 6

let loadMoreInFlight = false
// Shared by both activity loaders: they write the same three fields, so a stale one landing
// after a newer one must not win. Without this, a bodyweight-triggered `loadRecentActivity`
// resolving after a `loadMoreActivity` would snap `rangeStart` forward again and drop the
// months that were just paged in.
let activityRequestId = 0
let progressRequestId = 0

async function fetchActivityRange(start: string, end: string): Promise<DailyActivity[]> {
  const workouts = await db.workouts.where('date').between(start, end, true, true).toArray()
  if (workouts.length === 0) return []

  const workoutIds = workouts.map((workout) => workout.id)
  const sets = await db.sets.where('workoutId').anyOf(workoutIds).toArray()
  return computeDailyActivity(workouts, sets, useSettingsStore.getState().bodyweight)
}

async function hasWorkoutsBefore(date: string): Promise<boolean> {
  return (await db.workouts.where('date').below(date).count()) > 0
}

interface HistoryState {
  activityByDate: Map<string, DailyActivity>
  rangeStart: string | null
  hasMoreActivity: boolean
  loadRecentActivity: () => Promise<void>
  loadMoreActivity: () => Promise<void>

  detailWorkout: Workout | null
  detailExerciseGroups: ExerciseGroup[]
  loadWorkoutDetail: (workoutId: string) => Promise<void>

  progressTrend: ProgressPoint[]
  /** Which metric `progressTrend` holds — the chart's title and units follow it. */
  progressMetric: ProgressMetric
  loadProgressTrend: (exerciseTypeId: string) => Promise<void>
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  activityByDate: new Map(),
  rangeStart: null,
  hasMoreActivity: false,

  loadRecentActivity: async () => {
    const requestId = ++activityRequestId
    const end = toISODate(new Date())
    // Recompute over whatever range is already loaded, not just the initial window — callers
    // re-run this when the bodyweight setting changes, and collapsing back to six months would
    // blank out any older month the user had paged in and is currently looking at.
    const start = get().rangeStart ?? addMonths(end, -INITIAL_MONTHS)
    const [activities, hasMoreActivity] = await Promise.all([
      fetchActivityRange(start, end),
      hasWorkoutsBefore(start),
    ])
    if (requestId !== activityRequestId) return

    set({
      activityByDate: new Map(activities.map((activity) => [activity.date, activity])),
      rangeStart: start,
      hasMoreActivity,
    })
  },

  loadMoreActivity: async () => {
    if (loadMoreInFlight) return
    const { rangeStart, hasMoreActivity } = get()
    if (!rangeStart || !hasMoreActivity) return

    loadMoreInFlight = true
    try {
      const requestId = ++activityRequestId
      const end = addDays(rangeStart, -1)
      const start = addMonths(rangeStart, -LOAD_MORE_MONTHS)
      const [activities, hasMore] = await Promise.all([fetchActivityRange(start, end), hasWorkoutsBefore(start)])
      if (requestId !== activityRequestId) return

      // Re-read after the await rather than using the map captured above: a refresh that
      // resolved in the meantime has already replaced it with fresher numbers.
      const merged = new Map(get().activityByDate)
      for (const activity of activities) merged.set(activity.date, activity)

      set({ activityByDate: merged, rangeStart: start, hasMoreActivity: hasMore })
    } finally {
      loadMoreInFlight = false
    }
  },

  detailWorkout: null,
  detailExerciseGroups: [],

  loadWorkoutDetail: async (workoutId) => {
    set({ detailWorkout: null, detailExerciseGroups: [] })

    const workout = await db.workouts.get(workoutId)
    if (!workout) return

    const sets = await db.sets.where('workoutId').equals(workoutId).sortBy('createdAt')
    set({ detailWorkout: workout, detailExerciseGroups: groupSetsByExercise(sets) })
  },

  progressTrend: [],
  progressMetric: 'weight',

  loadProgressTrend: async (exerciseTypeId) => {
    const requestId = ++progressRequestId
    const metric: ProgressMetric = isBodyweightExercise(exerciseTypeId) ? 'reps' : 'weight'

    const sets = await db.sets.where('exerciseTypeId').equals(exerciseTypeId).toArray()
    if (sets.length === 0) {
      if (requestId === progressRequestId) set({ progressTrend: [], progressMetric: metric })
      return
    }

    const workoutIds = [...new Set(sets.map((workoutSet) => workoutSet.workoutId))]
    const workouts = await db.workouts.bulkGet(workoutIds)
    const workoutsById = new Map(
      workouts.filter((workout): workout is Workout => !!workout).map((workout) => [workout.id, workout]),
    )

    if (requestId === progressRequestId) {
      set({
        progressTrend: progressSeries(sets, workoutsById, metric, useSettingsStore.getState().bodyweight),
        progressMetric: metric,
      })
    }
  },
}))
