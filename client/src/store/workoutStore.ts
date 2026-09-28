import Dexie from 'dexie'
import { create } from 'zustand'
import { db } from '../db'
import { readPriorBests } from '../lib/priorBests'
import type { PersonalBest } from '../lib/records'
import type { SetValues } from '../lib/setInput'
import { getOrCreateWorkoutForDate, todayISO } from '../lib/workoutDay'
import { addWorkoutSet, deleteWorkoutSet, updateWorkoutSet } from '../lib/workoutSets'
import type { Routine, WorkoutSet } from '../types/workout'

let lastSessionRequestId = 0
let priorBestsDate: string | null = null

function getOrCreateTodayWorkout() {
  return getOrCreateWorkoutForDate(todayISO())
}

interface WorkoutState {
  /** The installed PWA is resumed rather than reopened, so "today" can roll over while mounted. */
  todayDate: string | null
  todaySets: WorkoutSet[]
  /**
   * Separates "still reading today" from "today is empty" — the two want different screens, and
   * the read takes long enough on a cold start to be seen. Without it the Log page renders its
   * first-set empty state over a session that already has twelve sets in it, on every resume,
   * which is how this app is normally opened. `historyStore.dayLoaded` is the same flag for the
   * day route, which had it first.
   */
  todayLoaded: boolean
  /**
   * The read was refused rather than empty. Dexie can reject — a full quota, private browsing, an
   * evicted store — and every load in this file used to await it with no catch, so the page sat on
   * "Reading today…" forever with nothing to say. `todayLoaded` still flips, because the read *is*
   * over; this is what separates "nothing logged" from "couldn't look".
   */
  todayFailed: boolean
  todayRoutine: Routine | null
  lastSessionSets: WorkoutSet[]
  lastSessionDate: string | null
  /**
   * What today's sets have to beat, per exercise — see `lib/records.ts`. Filled for every exercise
   * logged today and for the one in the form, so a record is known the moment its set lands. An
   * exercise absent from the map shows no records, which is also what a failed read shows.
   */
  todayPriorBests: ReadonlyMap<string, PersonalBest | null>
  loadToday: () => Promise<void>
  /** Resolves with the new set's id, which the Log page uses to flash the row it just added. */
  addSet: (exerciseTypeId: string, values: SetValues) => Promise<string>
  /** Corrects a logged set in place. A set that no longer exists is a no-op, not an error. */
  updateSet: (id: string, values: SetValues) => Promise<void>
  removeSet: (id: string) => Promise<void>
  loadLastSession: (exerciseTypeId: string) => Promise<void>
  loadPriorBests: (exerciseTypeIds: string[]) => Promise<void>
}

export const useWorkoutStore = create<WorkoutState>((set, get) => ({
  todayDate: null,
  todaySets: [],
  todayLoaded: false,
  todayFailed: false,
  todayRoutine: null,
  lastSessionSets: [],
  lastSessionDate: null,
  todayPriorBests: new Map(),

  loadToday: async () => {
    try {
      const date = todayISO()
      const workout = await getOrCreateWorkoutForDate(date)
      const sets = await db.sets.where('workoutId').equals(workout.id).sortBy('createdAt')
      const routine = workout.routineId ? ((await db.routines.get(workout.routineId)) ?? null) : null
      set({ todayDate: date, todaySets: sets, todayRoutine: routine, todayLoaded: true, todayFailed: false })
      void get().loadPriorBests(sets.map((workoutSet) => workoutSet.exerciseTypeId))
    } catch {
      // Leaves `todaySets` alone: a refresh that fails must not blank a session already on screen.
      set({ todayLoaded: true, todayFailed: true })
    }
  },

  addSet: async (exerciseTypeId, values) => {
    const date = todayISO()
    const entry = await addWorkoutSet(date, exerciseTypeId, values)
    if (date === get().todayDate) set((state) => ({ todaySets: [...state.todaySets, entry] }))
    else await get().loadToday()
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
    await deleteWorkoutSet(id)
    set((state) => ({ todaySets: state.todaySets.filter((workoutSet) => workoutSet.id !== id) }))
  },

  loadLastSession: async (exerciseTypeId) => {
    // Deliberately swallowed and left empty rather than reported: the last-session card is a
    // convenience beside the picker, and a second failure message for it would say the same
    // thing `todayFailed` already says, twice, on one screen.
    const requestId = ++lastSessionRequestId
    try {
      const lastSession = await readLastSession(exerciseTypeId)
      if (requestId === lastSessionRequestId) set(lastSession)
    } catch {
      if (requestId === lastSessionRequestId) set({ lastSessionSets: [], lastSessionDate: null })
    }
  },

  loadPriorBests: async (exerciseTypeIds) => {
    // Swallowed like `loadLastSession`: a record is a readout beside the log, and failing to find
    // one must not read as failing to log.
    const date = todayISO()
    try {
      const bests = await readPriorBests(exerciseTypeIds, date)
      if (date !== todayISO()) return
      // Merged, not replaced: the form's exercise and today's logged ones arrive by separate
      // reads, and the later must not drop the earlier. A new day starts from nothing.
      const carried = priorBestsDate === date ? get().todayPriorBests : []
      priorBestsDate = date
      set({ todayPriorBests: new Map([...carried, ...bests]) })
    } catch {
      // Leaves whatever is on screen: a failed refresh is not evidence that yesterday changed.
    }
  },
}))

/**
 * The last time this exercise was trained on any day but today. Split out of the action purely so
 * the action can be a `try` around it without burying the query two levels deeper.
 */
async function readLastSession(
  exerciseTypeId: string,
): Promise<Pick<WorkoutState, 'lastSessionSets' | 'lastSessionDate'>> {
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

  if (!latest) return { lastSessionSets: [], lastSessionDate: null }

  const [lastSessionSets, lastWorkout] = await Promise.all([
    db.sets
      .where('workoutId')
      .equals(latest.workoutId)
      .filter((workoutSet) => workoutSet.exerciseTypeId === exerciseTypeId)
      .sortBy('createdAt'),
    db.workouts.get(latest.workoutId),
  ])
  return { lastSessionSets, lastSessionDate: lastWorkout?.date ?? null }
}

// Planning today from the Log page goes through `planStore.assignRoutine`/`unassignDate` rather
// than a pair of actions here: those already write through `workoutDay` *and* keep `plannedDays`
// in step, and they call `loadToday()` back into this store when the day they touched is today.
