import { create } from 'zustand'
import { db } from '../db'
import { assignRoutineToDate, prunePastEmptyWorkouts, releaseWorkoutDay, todayISO } from '../lib/workoutDay'
import type { Routine, RoutineExercise } from '../types/workout'
import { useWorkoutStore } from './workoutStore'

/** Holds `routineId`, not a copy of the routine — an embedded copy would go stale on every edit. */
export interface PlannedDay {
  date: string
  workoutId: string
  routineId: string
}

// `loadPlan` runs from two pages; a slow one resolving late would clobber a landed mutation.
let planRequestId = 0

function byName(a: Routine, b: Routine): number {
  return a.name.localeCompare(b.name)
}

async function readRoutines(): Promise<Routine[]> {
  return (await db.routines.toArray()).sort(byName)
}

async function readPlannedDays(): Promise<PlannedDay[]> {
  const upcoming = await db.workouts.where('date').aboveOrEqual(todayISO()).sortBy('date')
  return upcoming
    .filter((workout) => workout.routineId !== undefined)
    .map((workout) => ({ date: workout.date, workoutId: workout.id, routineId: workout.routineId as string }))
}

async function refreshTodayIfAffected(date: string): Promise<void> {
  if (date === todayISO()) await useWorkoutStore.getState().loadToday()
}

interface PlanState {
  routines: Routine[]
  plannedDays: PlannedDay[]
  loaded: boolean

  loadPlan: () => Promise<void>
  createRoutine: (name: string) => Promise<string>
  renameRoutine: (id: string, name: string) => Promise<void>
  deleteRoutine: (id: string) => Promise<void>
  addRoutineExercise: (routineId: string, exerciseTypeId: string) => Promise<void>
  removeRoutineExercise: (routineId: string, exerciseTypeId: string) => Promise<void>
  moveRoutineExercise: (routineId: string, from: number, to: number) => Promise<void>
  assignRoutine: (date: string, routineId: string) => Promise<void>
  unassignDate: (date: string) => Promise<void>
}

export const usePlanStore = create<PlanState>((set) => ({
  routines: [],
  plannedDays: [],
  loaded: false,

  loadPlan: async () => {
    const requestId = ++planRequestId
    await prunePastEmptyWorkouts()

    const [routines, plannedDays] = await Promise.all([readRoutines(), readPlannedDays()])
    if (requestId !== planRequestId) return

    set({ routines, plannedDays, loaded: true })
  },

  createRoutine: async (name) => {
    const now = Date.now()
    const routine: Routine = {
      id: crypto.randomUUID(),
      name: name.trim(),
      exercises: [],
      createdAt: now,
      updatedAt: now,
    }

    await db.routines.add(routine)
    set((state) => ({ routines: [...state.routines, routine].sort(byName) }))
    return routine.id
  },

  renameRoutine: async (id, name) => {
    await writeRoutine(id, set, (routine) => ({ ...routine, name: name.trim() }))
  },

  deleteRoutine: async (id) => {
    // Strips the routine off *every* workout, past included: `backup.ts` rejects a workout
    // pointing at a routine the file doesn't contain.
    const affectedDates = await db.transaction('rw', db.workouts, db.sets, db.routines, async () => {
      const workouts = await db.workouts.where('routineId').equals(id).toArray()
      for (const workout of workouts) await releaseWorkoutDay(workout.date)
      await db.routines.delete(id)
      return workouts.map((workout) => workout.date)
    })

    set((state) => ({
      routines: state.routines.filter((routine) => routine.id !== id),
      plannedDays: state.plannedDays.filter((day) => day.routineId !== id),
    }))

    if (affectedDates.includes(todayISO())) await useWorkoutStore.getState().loadToday()
  },

  addRoutineExercise: async (routineId, exerciseTypeId) => {
    await writeRoutine(routineId, set, (routine) => {
      // Backstop for the no-duplicates rule; the picker already excludes what's here.
      if (routine.exercises.some((entry) => entry.exerciseTypeId === exerciseTypeId)) return routine
      return { ...routine, exercises: [...routine.exercises, { exerciseTypeId }] }
    })
  },

  removeRoutineExercise: async (routineId, exerciseTypeId) => {
    await writeRoutine(routineId, set, (routine) => ({
      ...routine,
      exercises: routine.exercises.filter((entry) => entry.exerciseTypeId !== exerciseTypeId),
    }))
  },

  moveRoutineExercise: async (routineId, from, to) => {
    await writeRoutine(routineId, set, (routine) => {
      if (to < 0 || to >= routine.exercises.length || from === to) return routine

      const exercises: RoutineExercise[] = [...routine.exercises]
      const [moved] = exercises.splice(from, 1)
      exercises.splice(to, 0, moved)
      return { ...routine, exercises }
    })
  },

  assignRoutine: async (date, routineId) => {
    // The date input's `min` is only an affordance; this is the invariant.
    if (date < todayISO()) return

    const workout = await assignRoutineToDate(date, routineId)
    set((state) => ({
      plannedDays: [
        ...state.plannedDays.filter((day) => day.date !== date),
        { date, workoutId: workout.id, routineId },
      ].sort((a, b) => a.date.localeCompare(b.date)),
    }))

    await refreshTodayIfAffected(date)
  },

  unassignDate: async (date) => {
    await releaseWorkoutDay(date)
    set((state) => ({ plannedDays: state.plannedDays.filter((day) => day.date !== date) }))
    await refreshTodayIfAffected(date)
  },
}))

/** Returning the input unchanged from `change` makes the write a no-op. */
async function writeRoutine(
  id: string,
  set: (partial: (state: PlanState) => Partial<PlanState>) => void,
  change: (routine: Routine) => Routine,
): Promise<void> {
  const current = await db.routines.get(id)
  if (!current) return

  const next = change(current)
  if (next === current) return

  const updated: Routine = { ...next, updatedAt: Date.now() }
  await db.routines.put(updated)
  set((state) => ({
    routines: state.routines.map((routine) => (routine.id === id ? updated : routine)).sort(byName),
  }))
}

export function routineForDay(routines: Routine[], day: PlannedDay): Routine | undefined {
  return routines.find((routine) => routine.id === day.routineId)
}
