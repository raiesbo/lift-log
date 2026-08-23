import { create } from 'zustand'
import { db } from '../db'
import { groupSetsByExercise, type ExerciseGroup } from '../lib/groupSets'
import type { Workout } from '../types/workout'

export interface WorkoutHistoryEntry {
  workout: Workout
  exerciseGroups: ExerciseGroup[]
}

interface HistoryState {
  entries: WorkoutHistoryEntry[]
  loadHistory: () => Promise<void>
}

async function buildHistory(): Promise<WorkoutHistoryEntry[]> {
  const workouts = await db.workouts.orderBy('date').reverse().toArray()
  if (workouts.length === 0) return []

  const workoutIds = workouts.map((workout) => workout.id)
  const sets = await db.sets.where('workoutId').anyOf(workoutIds).sortBy('createdAt')

  const setsByWorkout = new Map<string, typeof sets>()
  for (const workoutSet of sets) {
    const group = setsByWorkout.get(workoutSet.workoutId) ?? []
    group.push(workoutSet)
    setsByWorkout.set(workoutSet.workoutId, group)
  }

  return workouts
    .map((workout) => ({
      workout,
      exerciseGroups: groupSetsByExercise(setsByWorkout.get(workout.id) ?? []),
    }))
    .filter((entry) => entry.exerciseGroups.length > 0)
}

export const useHistoryStore = create<HistoryState>((set) => ({
  entries: [],

  loadHistory: async () => {
    const entries = await buildHistory()
    set({ entries })
  },
}))
