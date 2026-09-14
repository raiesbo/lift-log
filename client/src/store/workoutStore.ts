import Dexie from 'dexie'
import { create } from 'zustand'
import { db } from '../db'
import type { SetValues } from '../lib/setInput'
import { getOrCreateWorkoutForDate, todayISO } from '../lib/workoutDay'
import { addWorkoutSet, updateWorkoutSet } from '../lib/workoutSets'
import type { Routine, WorkoutSet } from '../types/workout'

function getOrCreateTodayWorkout() {
  return getOrCreateWorkoutForDate(todayISO())
}

interface WorkoutState {
  todaySets: WorkoutSet[]
  /**
   * Separates "still reading today" from "today is empty" — the two want different screens, and
   * the read takes long enough on a cold start to be seen. Without it the Log page renders its
   * first-set empty state over a session that already has twelve sets in it, on every resume,
   * which is how this app is normally opened. `historyStore.dayLoaded` is the same flag for the
   * day route, which had it first.
   */
  todayLoaded: boolean
  todayRoutine: Routine | null
  lastSessionSets: WorkoutSet[]
  lastSessionDate: string | null
  loadToday: () => Promise<void>
  /** Resolves with the new set's id, which the Log page uses to flash the row it just added. */
  addSet: (exerciseTypeId: string, values: SetValues) => Promise<string>
  /** Corrects a logged set in place. A set that no longer exists is a no-op, not an error. */
  updateSet: (id: string, values: SetValues) => Promise<void>
  removeSet: (id: string) => Promise<void>
  loadLastSession: (exerciseTypeId: string) => Promise<void>
}

export const useWorkoutStore = create<WorkoutState>((set) => ({
  todaySets: [],
  todayLoaded: false,
  todayRoutine: null,
  lastSessionSets: [],
  lastSessionDate: null,

  loadToday: async () => {
    const workout = await getOrCreateTodayWorkout()
    const sets = await db.sets.where('workoutId').equals(workout.id).sortBy('createdAt')
    const routine = workout.routineId ? ((await db.routines.get(workout.routineId)) ?? null) : null
    set({ todaySets: sets, todayRoutine: routine, todayLoaded: true })
  },

  addSet: async (exerciseTypeId, values) => {
    const workout = await getOrCreateTodayWorkout()
    const entry = await addWorkoutSet(workout.id, exerciseTypeId, values)
    set((state) => ({ todaySets: [...state.todaySets, entry] }))
    return entry.id
  },

  updateSet: async (id, values) => {
    const updated = await updateWorkoutSet(id, values)
    if (!updated) return
    set((state) => ({
      todaySets: state.todaySets.map((workoutSet) => (workoutSet.id === id ? updated : workoutSet)),
    }))
  },

  removeSet: async (id) => {
    await db.sets.delete(id)
    set((state) => ({ todaySets: state.todaySets.filter((workoutSet) => workoutSet.id !== id) }))
  },

  loadLastSession: async (exerciseTypeId) => {
    const todayWorkout = await getOrCreateTodayWorkout()

    /*
     * Newest-first over this one exercise, stopping at the first set belonging to any day but
     * today. The compound index is what makes `reverse()` mean "most recent": the plain
     * `exerciseTypeId` index orders ties by primary key, which is a random UUID. This used to
     * read every set the exercise had ever had and sort them in JS, on every change of the
     * picker — the only query in the app that grew with total history on an interaction path.
     */
    const latest = await db.sets
      .where('[exerciseTypeId+createdAt]')
      .between([exerciseTypeId, Dexie.minKey], [exerciseTypeId, Dexie.maxKey])
      .reverse()
      .filter((workoutSet) => workoutSet.workoutId !== todayWorkout.id)
      .first()

    if (!latest) {
      set({ lastSessionSets: [], lastSessionDate: null })
      return
    }

    const [lastSessionSets, lastWorkout] = await Promise.all([
      db.sets
        .where('workoutId')
        .equals(latest.workoutId)
        .filter((workoutSet) => workoutSet.exerciseTypeId === exerciseTypeId)
        .sortBy('createdAt'),
      db.workouts.get(latest.workoutId),
    ])
    set({ lastSessionSets, lastSessionDate: lastWorkout?.date ?? null })
  },
}))

// Planning today from the Log page goes through `planStore.assignRoutine`/`unassignDate` rather
// than a pair of actions here: those already write through `workoutDay` *and* keep `plannedDays`
// in step, and they call `loadToday()` back into this store when the day they touched is today.
