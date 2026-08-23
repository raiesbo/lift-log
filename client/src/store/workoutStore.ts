import { create } from 'zustand'
import { db } from '../db'
import type { Workout, WorkoutSet } from '../types/workout'

function todayDate(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

async function getOrCreateTodayWorkout(): Promise<Workout> {
  const date = todayDate()
  return db.transaction('rw', db.workouts, async () => {
    const existing = await db.workouts.where('date').equals(date).first()
    if (existing) return existing

    const workout: Workout = { id: crypto.randomUUID(), date }
    await db.workouts.add(workout)
    return workout
  })
}

interface WorkoutState {
  todaySets: WorkoutSet[]
  lastSessionSets: WorkoutSet[]
  lastSessionDate: string | null
  loadToday: () => Promise<void>
  addSet: (exerciseTypeId: string, weight: number, reps: number) => Promise<void>
  removeSet: (id: string) => Promise<void>
  loadLastSession: (exerciseTypeId: string) => Promise<void>
}

export const useWorkoutStore = create<WorkoutState>((set) => ({
  todaySets: [],
  lastSessionSets: [],
  lastSessionDate: null,

  loadToday: async () => {
    const workout = await getOrCreateTodayWorkout()
    const sets = await db.sets.where('workoutId').equals(workout.id).sortBy('createdAt')
    set({ todaySets: sets })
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
}))
