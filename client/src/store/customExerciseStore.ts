import { create } from 'zustand'
import { db } from '../db'
import {
  CUSTOM_EXERCISE_PREFIX,
  allExercises,
  getExercise,
  loadModelOfEquipment,
  registerCustomExercises,
} from '../lib/exerciseCatalog'
import type { MessageKey } from '../lib/i18n'
import { WRITE_FAILED } from '../lib/storageError'
import type { CustomExercise, Equipment, ExerciseType, MuscleGroup } from '../types/workout'
import { useFavoritesStore } from './favoritesStore'
import { useLocaleStore } from './localeStore'
import { usePlanStore } from './planStore'

export const CUSTOM_NAME_MAX_LENGTH = 60

export interface CustomExerciseInput {
  name: string
  muscleGroup: MuscleGroup
  equipment: Equipment
}

export type SaveResult = { ok: true; id: string } | { ok: false; messageKey: MessageKey }
/** `inUse` carries the count the refusal names, so the lifter knows what stands in the way. */
export type RemoveResult = { ok: true } | { ok: false; messageKey: MessageKey; inUse?: number }

interface CustomExerciseState {
  /** In the order they were added, which is the order every list shows them in. */
  exercises: CustomExercise[]
  /** The catalog followed by `exercises` — what every picker and the library list. */
  all: readonly ExerciseType[]
  addExercise: (input: CustomExerciseInput) => Promise<SaveResult>
  updateExercise: (id: string, input: CustomExerciseInput) => Promise<SaveResult>
  removeExercise: (id: string) => Promise<RemoveResult>
  /** How many logged sets reference it — what decides whether it can be deleted or change kind. */
  countSets: (id: string) => Promise<number>
}

function byCreation(a: CustomExercise, b: CustomExercise): number {
  return a.createdAt - b.createdAt
}

/**
 * Every change lands in three places at once: the registry the pure lookups read, this store's
 * state for the components that list exercises, and the locale store's `exerciseName`, whose
 * identity has to change so a rename re-renders everything that printed the old name.
 */
function publish(exercises: CustomExercise[]): Pick<CustomExerciseState, 'exercises' | 'all'> {
  registerCustomExercises(exercises)
  useLocaleStore.getState().rebindExerciseNames()
  return { exercises, all: allExercises() }
}

function validate(
  input: CustomExerciseInput,
  exercises: CustomExercise[],
  ownId?: string,
): { name: string } | { messageKey: MessageKey } {
  const name = input.name.trim()
  if (name === '') return { messageKey: 'customExercises.nameRequired' }
  if (name.length > CUSTOM_NAME_MAX_LENGTH) return { messageKey: 'customExercises.nameTooLong' }
  // Only against the lifter's own: a catalog name is allowed, because "Bench Press" with a pause
  // or on a particular machine is exactly the reason to add one.
  const folded = name.toLocaleLowerCase()
  if (exercises.some((exercise) => exercise.id !== ownId && exercise.name.toLocaleLowerCase() === folded)) {
    return { messageKey: 'customExercises.duplicateName' }
  }
  return { name }
}

export const useCustomExerciseStore = create<CustomExerciseState>((set, get) => ({
  exercises: [],
  all: allExercises(),

  addExercise: async (input) => {
    const checked = validate(input, get().exercises)
    if ('messageKey' in checked) return { ok: false, messageKey: checked.messageKey }

    const exercise: CustomExercise = {
      id: `${CUSTOM_EXERCISE_PREFIX}${crypto.randomUUID()}`,
      name: checked.name,
      muscleGroup: input.muscleGroup,
      equipment: input.equipment,
      createdAt: Date.now(),
    }
    try {
      await db.customExercises.add(exercise)
    } catch {
      return { ok: false, messageKey: WRITE_FAILED }
    }
    set(publish([...get().exercises, exercise]))
    return { ok: true, id: exercise.id }
  },

  updateExercise: async (id, input) => {
    const current = get().exercises.find((exercise) => exercise.id === id)
    if (!current) return { ok: false, messageKey: 'customExercises.gone' }

    const checked = validate(input, get().exercises, id)
    if ('messageKey' in checked) return { ok: false, messageKey: checked.messageKey }

    /*
     * A logged weight means total load, added load or the machine's help depending on the load
     * model, so moving an exercise between models would silently re-read every set already logged
     * — 80 on a push-up becoming 80 on top of the lifter. Any other equipment change is a label.
     */
    const crossesLoadModel = loadModelOfEquipment(current.equipment) !== loadModelOfEquipment(input.equipment)
    if (crossesLoadModel && (await get().countSets(id)) > 0) {
      return { ok: false, messageKey: 'customExercises.loadLocked' }
    }

    const updated: CustomExercise = { ...current, name: checked.name, muscleGroup: input.muscleGroup, equipment: input.equipment }
    try {
      await db.customExercises.put(updated)
    } catch {
      return { ok: false, messageKey: WRITE_FAILED }
    }
    set(publish(get().exercises.map((exercise) => (exercise.id === id ? updated : exercise))))
    return { ok: true, id }
  },

  /*
   * Refused while any set references it: those sets would outlive the name they were logged under
   * and read as "Unknown exercise" forever, and deleting them with it is the one-tap destruction of
   * history this app never offers. Routines are different — a routine entry is a plan, not a
   * record — so it is stripped from them in the same transaction, the way deleting a routine
   * strips its id from workouts.
   */
  removeExercise: async (id) => {
    if (!getExercise(id) || !get().exercises.some((exercise) => exercise.id === id)) {
      return { ok: false, messageKey: 'customExercises.gone' }
    }

    let inUse = 0
    try {
      await db.transaction('rw', db.sets, db.routines, db.customExercises, async () => {
        inUse = await db.sets.where('exerciseTypeId').equals(id).count()
        if (inUse > 0) return
        await db.routines
          .filter((routine) => routine.exercises.some((entry) => entry.exerciseTypeId === id))
          .modify((routine) => {
            routine.exercises = routine.exercises.filter((entry) => entry.exerciseTypeId !== id)
          })
        await db.customExercises.delete(id)
      })
    } catch {
      return { ok: false, messageKey: WRITE_FAILED }
    }
    if (inUse > 0) return { ok: false, messageKey: 'customExercises.inUse', inUse }

    set(publish(get().exercises.filter((exercise) => exercise.id !== id)))
    const favorites = useFavoritesStore.getState()
    if (favorites.favorites.has(id)) favorites.toggleFavorite(id)
    // The routines it was stripped from are cached there.
    void usePlanStore.getState().loadPlan()
    return { ok: true }
  },

  countSets: (id) => db.sets.where('exerciseTypeId').equals(id).count(),
}))

/**
 * Called from `main.tsx` before the first render, beside `initLocale`, so the Log page's picker
 * never paints without the lifter's own exercises and then grows them a frame later. A refused
 * read boots with the catalog alone: the sets that reference a custom exercise still render, as
 * "Unknown exercise", which is what a failed read can honestly say.
 */
export async function loadCustomExercises(): Promise<void> {
  try {
    const exercises = (await db.customExercises.toArray()).sort(byCreation)
    useCustomExerciseStore.setState(publish(exercises))
  } catch {
    // Left on the catalog alone.
  }
}

export function useAllExercises(): readonly ExerciseType[] {
  return useCustomExerciseStore((state) => state.all)
}
