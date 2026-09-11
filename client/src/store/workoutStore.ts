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
  todayRoutine: null,
  lastSessionSets: [],
  lastSessionDate: null,

  loadToday: async () => {
    const workout = await getOrCreateTodayWorkout()
    const sets = await db.sets.where('workoutId').equals(workout.id).sortBy('createdAt')
    const routine = workout.routineId ? ((await db.routines.get(workout.routineId)) ?? null) : null
    set({ todaySets: sets, todayRoutine: routine })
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
    const sets = await db.sets.where('exerciseTypeId').equals(exerciseTypeId).sortBy('createdAt')
    const previousSets = sets.filter((workoutSet) => workoutSet.workoutId !== todayWorkout.id)
    if (previousSets.length === 0) {
      set({ lastSessionSets: [], lastSessionDate: null })
      return
    }

    const lastWorkoutId = previousSets[previousSets.length - 1].workoutId
    const lastSessionSets = previousSets.filter((workoutSet) => workoutSet.workoutId === lastWorkoutId)
    const lastWorkout = await db.workouts.get(lastWorkoutId)
    set({ lastSessionSets, lastSessionDate: lastWorkout?.date ?? null })
  },
}))

// Planning today from the Log page goes through `planStore.assignRoutine`/`unassignDate` rather
// than a pair of actions here: those already write through `workoutDay` *and* keep `plannedDays`
// in step, and they call `loadToday()` back into this store when the day they touched is today.
