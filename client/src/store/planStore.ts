import { create } from 'zustand'
import { db } from '../db'
import {
  assignRoutineToDate,
  prunePastEmptyWorkouts,
  releaseWorkout,
  releaseWorkoutDay,
  todayISO,
} from '../lib/workoutDay'
import type { Routine, RoutineExercise, RoutineSetTarget } from '../types/workout'
import { useWorkoutStore } from './workoutStore'

export type RoutineTargetField = 'reps' | 'weight'

/** Holds `routineId`, not a copy of the routine — an embedded copy would go stale on every edit. */
export interface PlannedDay {
  date: string
  workoutId: string
  routineId: string
}

// `loadPlan` runs from three pages, and its result is a wholesale replacement of the state. Both
// a newer load *and* any mutation bump this, so an in-flight load that resolves afterwards bails
// instead of overwriting the change that landed while it was reading.
let planRequestId = 0

// `loadPlan` runs on the mount of three separate pages, and the sweep it used to open with reads
// the primary keys of every past workout plus every set belonging to them — a full-history scan
// per navigation. Once a day is enough: a day rolling over under a resumed app strands
// yesterday's row, and `historyStore.removeDaySet` prunes its own day.
let sweptOn: string | null = null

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
  /** The read was refused rather than empty — see `workoutStore.todayFailed`. */
  loadFailed: boolean
  /**
   * The last write was refused. One flag for the whole store rather than one per action: the two
   * pages that mutate a plan show one message each, and a routine editor that reported "couldn't
   * reorder" separately from "couldn't rename" would be naming the call rather than the problem,
   * which is the same on every path — this device will not hold the write.
   */
  writeFailed: boolean

  loadPlan: () => Promise<void>
  /** Resolves with the new routine's id, or `undefined` when the write was refused. */
  createRoutine: (name: string) => Promise<string | undefined>
  renameRoutine: (id: string, name: string) => Promise<void>
  deleteRoutine: (id: string) => Promise<void>
  addRoutineExercise: (routineId: string, exerciseTypeId: string) => Promise<void>
  removeRoutineExercise: (routineId: string, exerciseTypeId: string) => Promise<void>
  moveRoutineExercise: (routineId: string, from: number, to: number) => Promise<void>
  addRoutineTargetSet: (routineId: string, exerciseTypeId: string) => Promise<void>
  removeRoutineTargetSet: (routineId: string, exerciseTypeId: string, index: number) => Promise<void>
  setRoutineTargetField: (
    routineId: string,
    exerciseTypeId: string,
    index: number,
    field: RoutineTargetField,
    value: number | undefined,
  ) => Promise<void>
  assignRoutine: (date: string, routineId: string) => Promise<void>
  unassignDate: (date: string) => Promise<void>
}

export const usePlanStore = create<PlanState>((set) => ({
  routines: [],
  plannedDays: [],
  loaded: false,
  loadFailed: false,
  writeFailed: false,

  loadPlan: async () => {
    const requestId = ++planRequestId
    try {
      const today = todayISO()
      if (sweptOn !== today) {
        // Marked even if the sweep is what threw: it is housekeeping, and retrying it on every
        // navigation of a database that cannot be written is a full scan per page for no gain.
        // The rows it would have removed are stale, not wrong.
        sweptOn = today
        await prunePastEmptyWorkouts()
      }

      const [routines, plannedDays] = await Promise.all([readRoutines(), readPlannedDays()])
      if (requestId !== planRequestId) return

      set({ routines, plannedDays, loaded: true, loadFailed: false })
    } catch {
      set({ loaded: true, loadFailed: true })
    }
  },

  createRoutine: async (name) => {
    planRequestId++
    const now = Date.now()
    const routine: Routine = {
      id: crypto.randomUUID(),
      name: name.trim(),
      exercises: [],
      createdAt: now,
      updatedAt: now,
    }

    try {
      await db.routines.add(routine)
    } catch {
      // Returns nothing rather than the id, so the caller can't navigate into an editor for a
      // routine that was never written.
      set({ writeFailed: true })
      return undefined
    }
    set((state) => ({ routines: [...state.routines, routine].sort(byName), writeFailed: false }))
    return routine.id
  },

  renameRoutine: async (id, name) => {
    await writeRoutine(id, set, (routine) => ({ ...routine, name: name.trim() }))
  },

  deleteRoutine: async (id) => {
    planRequestId++
    // Strips the routine off *every* workout, past included: `backup.ts` rejects a workout
    // pointing at a routine the file doesn't contain.
    let affectedDates: string[]
    try {
      affectedDates = await db.transaction('rw', db.workouts, db.sets, db.routines, async () => {
        const workouts = await db.workouts.where('routineId').equals(id).toArray()
        for (const workout of workouts) await releaseWorkout(workout)
        await db.routines.delete(id)
        return workouts.map((workout) => workout.date)
      })
    } catch {
      // The transaction rolled back, so the routine and every plan pointing at it are still
      // there — leaving the lists untouched is what keeps the screen true.
      set({ writeFailed: true })
      return
    }

    set((state) => ({
      routines: state.routines.filter((routine) => routine.id !== id),
      plannedDays: state.plannedDays.filter((day) => day.routineId !== id),
      writeFailed: false,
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
      // `from` is bounds-checked as well as `to`: it comes from a rendered index, so a removal
      // landing in between would make `splice(from, 1)` return nothing and splice `undefined`
      // into the persisted list, which then throws on every later render of the routine.
      if (from < 0 || from >= routine.exercises.length) return routine
      if (to < 0 || to >= routine.exercises.length || from === to) return routine

      const exercises: RoutineExercise[] = [...routine.exercises]
      const [moved] = exercises.splice(from, 1)
      exercises.splice(to, 0, moved)
      return { ...routine, exercises }
    })
  },

  /**
   * Appends a set, **copying the one before it**. Uniform prescriptions are the common case —
   * 3x5 at 100kg — and without the copy they would cost the same two numbers typed three times.
   * With it, uniform is three taps and two numbers, and a pyramid is three taps and two edits.
   */
  addRoutineTargetSet: async (routineId, exerciseTypeId) => {
    await writeRoutine(routineId, set, (routine) =>
      changeEntry(routine, exerciseTypeId, (entry) => {
        const targets = entry.targets ?? []
        const previous = targets[targets.length - 1]
        return { ...entry, targets: [...targets, previous ? { ...previous } : {}] }
      }),
    )
  },

  removeRoutineTargetSet: async (routineId, exerciseTypeId, index) => {
    await writeRoutine(routineId, set, (routine) =>
      changeEntry(routine, exerciseTypeId, (entry) => {
        const targets = (entry.targets ?? []).filter((_, i) => i !== index)
        // An emptied list drops the key: "prescribes nothing" and "prescribes zero sets" are the
        // same thing, and only one of them should be representable.
        const next: RoutineExercise = { ...entry, targets }
        if (targets.length === 0) delete next.targets
        return next
      }),
    )
  },

  setRoutineTargetField: async (routineId, exerciseTypeId, index, field, value) => {
    await writeRoutine(routineId, set, (routine) =>
      changeEntry(routine, exerciseTypeId, (entry) => {
        const targets = (entry.targets ?? []).map((target, i) => {
          if (i !== index) return target
          const next: RoutineSetTarget = { ...target }
          // Deleted rather than set to `undefined`: "no number here" has to be an absent key, or
          // the backup carries `"reps": null` shaped holes for `isRoutine` to tolerate.
          if (value === undefined) delete next[field]
          else next[field] = value
          return next
        })
        return { ...entry, targets }
      }),
    )
  },

  assignRoutine: async (date, routineId) => {
    // The date input's `min` is only an affordance; this is the invariant.
    if (date < todayISO()) return
    planRequestId++

    let workout
    try {
      workout = await assignRoutineToDate(date, routineId)
    } catch {
      set({ writeFailed: true })
      return
    }
    // The routine went away under us — nothing was written, so don't claim the day either.
    if (!workout) return

    set((state) => ({
      plannedDays: [
        ...state.plannedDays.filter((day) => day.date !== date),
        { date, workoutId: workout.id, routineId },
      ].sort((a, b) => a.date.localeCompare(b.date)),
      writeFailed: false,
    }))

    await refreshTodayIfAffected(date)
  },

  unassignDate: async (date) => {
    planRequestId++
    try {
      await releaseWorkoutDay(date)
    } catch {
      set({ writeFailed: true })
      return
    }
    set((state) => ({
      plannedDays: state.plannedDays.filter((day) => day.date !== date),
      writeFailed: false,
    }))
    await refreshTodayIfAffected(date)
  },
}))

/**
 * Returning the input unchanged from `change` makes the write a no-op. The read-modify-write runs
 * inside a transaction so two of these can't interleave: the reorder arrows are built to be tapped
 * repeatedly, and an unwrapped `get` could otherwise read state from before the previous `put`
 * landed and silently drop that move.
 */
async function writeRoutine(
  id: string,
  set: (partial: (state: PlanState) => Partial<PlanState>) => void,
  change: (routine: Routine) => Routine,
): Promise<void> {
  planRequestId++
  let updated: Routine | undefined
  try {
    updated = await db.transaction('rw', db.routines, async () => {
      const current = await db.routines.get(id)
      if (!current) return undefined

      const next = change(current)
      if (next === current) return undefined

      const result: Routine = { ...next, updatedAt: Date.now() }
      await db.routines.put(result)
      return result
    })
  } catch {
    // Seven of this store's mutations go through here, which is why the catch lives here rather
    // than seven times over. The in-memory routine is left as it was, so the editor keeps showing
    // what is actually stored rather than a change that did not land.
    set(() => ({ writeFailed: true }))
    return
  }
  if (!updated) return

  const result = updated
  set((state) => ({
    routines: state.routines.map((routine) => (routine.id === id ? result : routine)).sort(byName),
    writeFailed: false,
  }))
}

/** A routine is keyed by `exerciseTypeId` — at most one entry each — so the id names the entry. */
function changeEntry(
  routine: Routine,
  exerciseTypeId: string,
  change: (entry: RoutineExercise) => RoutineExercise,
): Routine {
  return {
    ...routine,
    exercises: routine.exercises.map((entry) => (entry.exerciseTypeId === exerciseTypeId ? change(entry) : entry)),
  }
}

export function routineForDay(routines: Routine[], day: PlannedDay): Routine | undefined {
  return routines.find((routine) => routine.id === day.routineId)
}
