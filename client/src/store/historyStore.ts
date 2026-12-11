import { create } from 'zustand'
import { db } from '../db'
import { addDays, addMonths, toISODate } from '../lib/date'
import { computeDailyActivity, type DailyActivity } from '../lib/dailyActivity'
import { readExerciseHistory } from '../lib/exerciseHistory'
import { readPriorBests } from '../lib/priorBests'
import { recordBoard, type BoardRecord, type PersonalBest } from '../lib/records'
import type { SetValues } from '../lib/setInput'
import {
  oneRepMaxSeries,
  progressMetricFor,
  progressSeries,
  type ProgressMetric,
  type ProgressPoint,
} from '../lib/trends'
import { findWorkoutByDate, pruneWorkoutDayIfEmpty, todayISO } from '../lib/workoutDay'
import { addWorkoutSet, deleteWorkoutSet, updateWorkoutSet } from '../lib/workoutSets'
import type { WorkoutSet } from '../types/workout'
import { useSettingsStore } from './settingsStore'
import { useWorkoutStore } from './workoutStore'

const INITIAL_MONTHS = 6
const LOAD_MORE_MONTHS = 6

let loadMoreInFlight = false
// Shared by both activity loaders: they write the same three fields, so a stale one landing
// after a newer one must not win. Without this, a bodyweight-triggered `loadRecentActivity`
// resolving after a `loadMoreActivity` would snap `rangeStart` forward again and drop the
// months that were just paged in.
let activityRequestId = 0
let progressRequestId = 0
let dayRequestId = 0
let boardRequestId = 0

async function fetchActivityRange(start: string, end: string): Promise<DailyActivity[]> {
  const workouts = await db.workouts.where('date').between(start, end, true, true).toArray()
  if (workouts.length === 0) return []

  const workoutIds = workouts.map((workout) => workout.id)
  const sets = await db.sets.where('workoutId').anyOf(workoutIds).toArray()
  return computeDailyActivity(workouts, sets, useSettingsStore.getState().bodyweightLog)
}

async function hasWorkoutsBefore(date: string): Promise<boolean> {
  return (await db.workouts.where('date').below(date).count()) > 0
}

interface HistoryState {
  activityByDate: Map<string, DailyActivity>
  rangeStart: string | null
  hasMoreActivity: boolean
  /**
   * The activity read was refused rather than empty. This one matters more than it looks: with no
   * flag, History renders "No workouts logged yet — log today's first set" over a full log it
   * simply could not open, which is a worse answer than saying nothing.
   */
  activityFailed: boolean
  loadRecentActivity: () => Promise<void>
  loadMoreActivity: () => Promise<void>

  /**
   * The day the detail page is showing, set before its data arrives — both so mutations know
   * which date to write to, and so the page can tell "these sets are mine" from "these sets are
   * the day I was looking at a moment ago", which is what the store still holds on arrival.
   */
  dayDate: string | null
  daySets: WorkoutSet[]
  /** Separates "still reading" from "that day is empty"; the two want different screens. */
  dayLoaded: boolean
  /** And this separates both from "couldn't read" — see `workoutStore.todayFailed`. */
  dayFailed: boolean
  /** What this day's sets had to beat — `workoutStore.todayPriorBests` for the day on screen. */
  dayPriorBests: ReadonlyMap<string, PersonalBest | null>
  loadDayPriorBests: (exerciseTypeIds: string[]) => Promise<void>
  loadDay: (date: string) => Promise<void>
  /** Re-reads the open day in place. `loadDay` blanks it first, which is right on arrival and a flash on a day already on screen. */
  refreshDay: () => Promise<void>
  /** Resolves with the new set's id so the day page can flash the row, exactly as the Log page does. */
  addDaySet: (exerciseTypeId: string, values: SetValues) => Promise<string | undefined>
  updateDaySet: (id: string, values: SetValues) => Promise<void>
  removeDaySet: (id: string) => Promise<void>

  progressTrend: ProgressPoint[]
  /** Which metric `progressTrend` holds — the chart's title and units follow it. */
  progressMetric: ProgressMetric
  loadProgressTrend: (exerciseTypeId: string) => Promise<void>

  /**
   * Every trained exercise's bests, most recently improved first; `null` until the first read.
   * All-time rather than the loaded activity range, because a record from a year ago is still the
   * number to beat.
   */
  recordBoard: BoardRecord[] | null
  loadRecordBoard: () => Promise<void>
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  activityByDate: new Map(),
  rangeStart: null,
  hasMoreActivity: false,
  activityFailed: false,

  loadRecentActivity: async () => {
    const requestId = ++activityRequestId
    try {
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
        activityFailed: false,
      })
    } catch {
      // `activityByDate` is left alone for the same reason `loadToday` leaves `todaySets` alone:
      // this reruns when the bodyweight setting changes, over a calendar already on screen.
      set({ activityFailed: true })
    }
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
    } catch {
      set({ activityFailed: true })
    } finally {
      loadMoreInFlight = false
    }
  },

  dayDate: null,
  daySets: [],
  dayLoaded: false,
  dayFailed: false,
  dayPriorBests: new Map(),

  loadDayPriorBests: async (exerciseTypeIds) => {
    const date = get().dayDate
    if (!date) return
    try {
      const bests = await readPriorBests(exerciseTypeIds, date)
      // Guarded like `addDaySet`: an answer for the day that was open must not mark the one that is.
      set((state) => (state.dayDate === date ? { dayPriorBests: new Map([...state.dayPriorBests, ...bests]) } : {}))
    } catch {
      // Swallowed for the reason `workoutStore.loadPriorBests` gives.
    }
  },

  loadDay: async (date) => {
    const requestId = ++dayRequestId
    set({ dayDate: date, daySets: [], dayLoaded: false, dayFailed: false, dayPriorBests: new Map() })

    try {
      const workout = await findWorkoutByDate(date)
      const sets = workout ? await db.sets.where('workoutId').equals(workout.id).sortBy('createdAt') : []
      if (requestId !== dayRequestId) return

      set({ daySets: sets, dayLoaded: true })
      void get().loadDayPriorBests(sets.map((workoutSet) => workoutSet.exerciseTypeId))
    } catch {
      if (requestId !== dayRequestId) return
      set({ dayLoaded: true, dayFailed: true })
    }
  },

  refreshDay: async () => {
    const date = get().dayDate
    if (date === null) return
    const requestId = ++dayRequestId

    try {
      const workout = await findWorkoutByDate(date)
      const sets = workout ? await db.sets.where('workoutId').equals(workout.id).sortBy('createdAt') : []
      if (requestId !== dayRequestId) return

      set({ daySets: sets, dayLoaded: true, dayFailed: false })
      void get().loadDayPriorBests(sets.map((workoutSet) => workoutSet.exerciseTypeId))
    } catch {
      // What is on screen is still what this device last read; a failed refresh leaves it.
    }
  },

  addDaySet: async (exerciseTypeId, values) => {
    const date = get().dayDate
    if (!date) return undefined

    // The `Workout` row is created with the set and not when the page opened: a day you looked at
    // and logged nothing against must not leave a row behind, since `hasWorkoutsBefore` counts
    // rows to decide whether History has another month to page into.
    const entry = await addWorkoutSet(date, exerciseTypeId, values)
    dayRequestId++

    // Guarded on the date: the page can be navigated away from while the write is in flight,
    // and the set belongs to the day it was written to, not to whichever one is on screen now.
    set((state) => (state.dayDate === date ? { daySets: [...state.daySets, entry] } : {}))
    await refreshDerived(date)
    return entry.id
  },

  updateDaySet: async (id, values) => {
    const updated = await updateWorkoutSet(id, values)
    if (!updated) return
    dayRequestId++

    set((state) => ({ daySets: state.daySets.map((workoutSet) => (workoutSet.id === id ? updated : workoutSet)) }))
    await refreshDerived(get().dayDate)
  },

  removeDaySet: async (id) => {
    await deleteWorkoutSet(id)
    dayRequestId++

    set((state) => ({ daySets: state.daySets.filter((workoutSet) => workoutSet.id !== id) }))
    const date = get().dayDate
    if (date) await pruneWorkoutDayIfEmpty(date)
    await refreshDerived(date)
  },

  progressTrend: [],
  progressMetric: 'weight',

  loadProgressTrend: async (exerciseTypeId) => {
    const requestId = ++progressRequestId

    let trend: { points: ProgressPoint[]; metric: ProgressMetric }
    try {
      trend = await readProgressTrend(exerciseTypeId)
    } catch {
      // Same call as `loadLastSession`: the chart is secondary, and History already says when the
      // log itself can't be read.
      trend = { points: [], metric: progressMetricFor(exerciseTypeId, []) }
    }

    if (requestId === progressRequestId) set({ progressTrend: trend.points, progressMetric: trend.metric })
  },

  recordBoard: null,

  loadRecordBoard: async () => {
    const requestId = ++boardRequestId
    try {
      const [sets, workouts] = await Promise.all([db.sets.toArray(), db.workouts.toArray()])
      const board = recordBoard(sets, new Map(workouts.map((workout) => [workout.id, workout])))
      if (requestId === boardRequestId) set({ recordBoard: board })
    } catch {
      // No board rather than a broken one: History already says when the log can't be read.
      if (requestId === boardRequestId) set({ recordBoard: [] })
    }
  },
}))

async function readProgressTrend(exerciseTypeId: string): Promise<{ points: ProgressPoint[]; metric: ProgressMetric }> {
  const { sets, workoutsById } = await readExerciseHistory(exerciseTypeId)
  const metric = progressMetricFor(exerciseTypeId, sets)
  if (sets.length === 0) return { points: [], metric }

  const points = progressSeries(sets, workoutsById, metric, useSettingsStore.getState().bodyweightLog)
  if (metric === 'weight') {
    const e1rmByDate = oneRepMaxSeries(sets, workoutsById)
    for (const point of points) point.e1rm = e1rmByDate.get(point.date)
  }
  return { points, metric }
}

/**
 * Everything a day's sets feed that isn't the day itself: the heatmap and the trend charts read
 * their own copies of the same rows, and the Log page holds today's. Editing a past day is rare
 * enough that recomputing the loaded range beats tracking which of them a single set touched.
 */
async function refreshDerived(date: string | null): Promise<void> {
  await Promise.all([useHistoryStore.getState().loadRecentActivity(), useHistoryStore.getState().loadRecordBoard()])
  if (date === todayISO()) await useWorkoutStore.getState().loadToday()
}
