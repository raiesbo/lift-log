import { useRef, useState } from 'react'
import { exerciseName, isBodyweightExercise } from '../lib/exerciseCatalog'
import { formatLoad } from '../lib/load'
import { validateSetInput, type SetInputError, type SetValues } from '../lib/setInput'
import type { WeightUnit } from '../lib/units'
import type { WorkoutSet } from '../types/workout'
import { useAnnouncement } from './useAnnouncement'
import { useSetStamp } from './useSetStamp'

interface SetLoggerOptions {
  /** The sets currently on screen. Read only for the announcement's ordinal. */
  sets: WorkoutSet[]
  unit: WeightUnit
  /** Resolves with the new set's id, or `undefined` when nothing was written. */
  addSet: (exerciseTypeId: string, values: SetValues) => Promise<string | undefined>
  updateSet: (id: string, values: SetValues) => Promise<void>
  removeSet: (id: string) => Promise<void>
  /** Used on mount only, like any `useState` seed. */
  initialExerciseId: string
}

/**
 * Everything behind a form that logs a set: the two fields, the exercise selection, and the three
 * mutations with their stamp and their spoken confirmation.
 *
 * Shared because the two pages that log sets are the same instrument in two registers — the Log
 * page is read at arm's length between sets, the day page is filled in afterwards from memory —
 * and past the markup they differed in nothing. The copies had already started carrying notes to
 * each other ("the same sentence the Log page speaks"), which is a sync obligation a reader has
 * to honour by hand and so eventually won't. `useSetStamp` and `useAnnouncement` came out of this
 * same pair for the same reason; this is the last of the three.
 *
 * The caller keeps its markup, its store and anything only it has: the Log page builds its plan
 * prefill on top of `selectExercise` and the two field setters.
 */
export function useSetLogger({ sets, unit, addSet, updateSet, removeSet, initialExerciseId }: SetLoggerOptions) {
  const [exerciseTypeId, setExerciseTypeId] = useState(initialExerciseId)
  const [weight, setWeightValue] = useState('')
  const [reps, setRepsValue] = useState('')
  const [formError, setFormError] = useState<SetInputError | null>(null)
  const { sessionRef, flashedSetId, stamp } = useSetStamp()
  const { message: announcement, announce } = useAnnouncement()
  const weightInput = useRef<HTMLInputElement>(null)
  const isBodyweight = isBodyweightExercise(exerciseTypeId)

  /**
   * Typing into either field clears the error it raised. The message names a field and how to
   * fix it, so it must not outlive the fix — and leaving that to each form meant four handlers
   * each remembering to do it.
   */
  function setWeight(value: string) {
    setWeightValue(value)
    setFormError(null)
  }

  function setReps(value: string) {
    setRepsValue(value)
    setFormError(null)
  }

  /**
   * The only way to change the selected exercise. `weight` means total load on one side of the
   * bodyweight boundary and added load on the other, so an unsubmitted value must not cross it —
   * every caller goes through here rather than `setExerciseTypeId`.
   */
  function selectExercise(nextId: string) {
    if (isBodyweightExercise(nextId) !== isBodyweight) setWeight('')
    setExerciseTypeId(nextId)
    setFormError(null)
  }

  /** Reload an exercise the page already names — the session list's group marks. */
  function selectAndFocus(nextId: string) {
    selectExercise(nextId)
    // Inside a tap handler, so iOS treats it as a user gesture and opens the keyboard.
    weightInput.current?.focus()
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    const result = validateSetInput(weight, reps, isBodyweight, unit)
    if (result.error) {
      setFormError(result.error)
      return
    }

    setFormError(null)
    stamp(await addSet(exerciseTypeId, result.values))
    // The ordinal is what a lifter actually tracks mid-exercise, and it is the half of this
    // sentence that changes between otherwise identical sets.
    const setNumber = sets.filter((entry) => entry.exerciseTypeId === exerciseTypeId).length + 1
    announce(
      `Logged ${exerciseName(exerciseTypeId)} set ${setNumber}, ${formatLoad(exerciseTypeId, result.values.weight, unit)} by ${result.values.reps} reps.`,
    )
    setWeight('')
    setReps('')
  }

  /** A correction stamps the row it landed on, the same way logging a new set stamps its own. */
  async function handleEditSet(id: string, values: SetValues, setExerciseTypeId: string) {
    await updateSet(id, values)
    stamp(id)
    announce(`Set updated to ${formatLoad(setExerciseTypeId, values.weight, unit)} by ${values.reps} reps.`)
  }

  async function handleRemoveSet(id: string) {
    await removeSet(id)
    announce('Set removed.')
  }

  return {
    exerciseTypeId,
    isBodyweight,
    weight,
    setWeight,
    reps,
    setReps,
    formError,
    weightInput,
    sessionRef,
    flashedSetId,
    announcement,
    selectExercise,
    selectAndFocus,
    handleSubmit,
    handleEditSet,
    handleRemoveSet,
  }
}
