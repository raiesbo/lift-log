import { create } from 'zustand'
import { db } from '../db'
import { assignRoutineToDate, getOrCreateWorkoutForDate, releaseWorkoutDay, todayISO } from '../lib/workoutDay'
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
  addSet: (exerciseTypeId: string, weight: number, reps: number) => Promise<void>
  removeSet: (id: string) => Promise<void>
  loadLastSession: (exerciseTypeId: string) => Promise<void>
  applyRoutineToToday: (routineId: string) => Promise<void>
  clearTodayRoutine: () => Promise<void>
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

  addSet: async (exerciseTypeId, weight, reps) => {
    const workout = await getOrCreateTodayWorkout()
    const entry: WorkoutSet = {
      id: crypto.randomUUID(),
      workoutId: workout.id,
      exerciseTypeId,
      weight,
      reps,
      createdAt: Date.now(),
    }

    await db.sets.add(entry)
    set((state) => ({ todaySets: [...state.todaySets, entry] }))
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

  applyRoutineToToday: async (routineId) => {
    await assignRoutineToDate(todayISO(), routineId)
    const routine = (await db.routines.get(routineId)) ?? null
    set({ todayRoutine: routine })
  },

  clearTodayRoutine: async () => {
    // Deletes the row when nothing is logged, so re-create it — safe, since that branch only
    // fires when no set references the old id.
    await releaseWorkoutDay(todayISO())
    const workout = await getOrCreateTodayWorkout()
    const sets = await db.sets.where('workoutId').equals(workout.id).sortBy('createdAt')
    set({ todaySets: sets, todayRoutine: null })
  },
}))
