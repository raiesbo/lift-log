import { create } from 'zustand'
import { db } from '../db'
import { addDays, addMonths, toISODate } from '../lib/date'
import { computeDailyActivity, type DailyActivity } from '../lib/dailyActivity'
import { groupSetsByExercise, type ExerciseGroup } from '../lib/groupSets'
import { maxWeightSeries, type MaxWeightPoint } from '../lib/trends'
import type { Workout } from '../types/workout'

const INITIAL_MONTHS = 6
const LOAD_MORE_MONTHS = 6

let loadMoreInFlight = false
let maxWeightRequestId = 0

async function fetchActivityRange(start: string, end: string): Promise<DailyActivity[]> {
  const workouts = await db.workouts.where('date').between(start, end, true, true).toArray()
  if (workouts.length === 0) return []

  const workoutIds = workouts.map((workout) => workout.id)
  const sets = await db.sets.where('workoutId').anyOf(workoutIds).toArray()
  return computeDailyActivity(workouts, sets)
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

  maxWeightTrend: MaxWeightPoint[]
  loadMaxWeightTrend: (exerciseTypeId: string) => Promise<void>
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  activityByDate: new Map(),
  rangeStart: null,
  hasMoreActivity: false,

  loadRecentActivity: async () => {
    const end = toISODate(new Date())
    const start = addMonths(end, -INITIAL_MONTHS)
    const [activities, hasMoreActivity] = await Promise.all([
      fetchActivityRange(start, end),
      hasWorkoutsBefore(start),
    ])

    set({
      activityByDate: new Map(activities.map((activity) => [activity.date, activity])),
      rangeStart: start,
      hasMoreActivity,
    })
  },

  loadMoreActivity: async () => {
    if (loadMoreInFlight) return
    const { rangeStart, activityByDate, hasMoreActivity } = get()
    if (!rangeStart || !hasMoreActivity) return

    loadMoreInFlight = true
    try {
      const end = addDays(rangeStart, -1)
      const start = addMonths(rangeStart, -LOAD_MORE_MONTHS)
      const [activities, hasMore] = await Promise.all([fetchActivityRange(start, end), hasWorkoutsBefore(start)])

      const merged = new Map(activityByDate)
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

  maxWeightTrend: [],

  loadMaxWeightTrend: async (exerciseTypeId) => {
    const requestId = ++maxWeightRequestId

    const sets = await db.sets.where('exerciseTypeId').equals(exerciseTypeId).toArray()
    if (sets.length === 0) {
      if (requestId === maxWeightRequestId) set({ maxWeightTrend: [] })
      return
    }

    const workoutIds = [...new Set(sets.map((workoutSet) => workoutSet.workoutId))]
    const workouts = await db.workouts.bulkGet(workoutIds)
    const workoutsById = new Map(
      workouts.filter((workout): workout is Workout => !!workout).map((workout) => [workout.id, workout]),
    )

    if (requestId === maxWeightRequestId) set({ maxWeightTrend: maxWeightSeries(sets, workoutsById) })
  },
}))
