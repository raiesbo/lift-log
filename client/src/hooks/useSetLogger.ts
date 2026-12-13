import { useRef, useState } from 'react'
import { isBodyweightExercise } from '../lib/exerciseCatalog'
import { formatLoad } from '../lib/load'
import { ensurePersistentStorage } from '../lib/persistentStorage'
import { bestOf, isEstimateOnly, isRepMaxOnly, recordKinds, type PersonalBest } from '../lib/records'
import { validateSetInput, type SetInputError, type SetValues } from '../lib/setInput'
import { WRITE_FAILED } from '../lib/storageError'
import type { MessageKey } from '../lib/i18n'
import type { WeightUnit } from '../lib/units'
import { useExerciseName, useT } from '../store/localeStore'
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
  /** What the page's day has to beat per exercise, so a record can be spoken as well as shown. */
  priorBests: ReadonlyMap<string, PersonalBest | null>
  /** After a new set is written — not a correction or a removal. The Log page starts the rest timer here. */
  onLogged?: () => void
}

/**
 * Everything behind a form that logs a set: the two fields, the exercise selection, and the three
 * mutations with their stamp and their spoken confirmation. Shared by the Log page and the day
 * page, which past their markup differ in nothing; `useSetStamp` and `useAnnouncement` came out
 * of the same pair.
 *
 * The caller keeps its markup, its store and anything only it has: the Log page builds its plan
 * prefill on top of `selectExercise` and the two field setters.
 */
export function useSetLogger({
  sets,
  unit,
  addSet,
  updateSet,
  removeSet,
  initialExerciseId,
  priorBests,
  onLogged,
}: SetLoggerOptions) {
  const [exerciseTypeId, setExerciseTypeId] = useState(initialExerciseId)
  const [weight, setWeightValue] = useState('')
  const [reps, setRepsValue] = useState('')
  const [formError, setFormError] = useState<SetInputError | null>(null)
  /*
   * Separate from `formError` because it is not about a field. A rejected Dexie write used to be
   * completely silent — the await threw out of an async event handler, the fields kept their
   * values, no row appeared and no stamp fired. In a basement, mid-set, that is a tap you assume
   * you missed. It is cleared by the next edit like `formError` is, since typing is a retry.
   */
  const [writeError, setWriteError] = useState<MessageKey | null>(null)
  const { sessionRef, flashedSetId, stamp } = useSetStamp()
  const { message: announcement, announce } = useAnnouncement()
  const t = useT()
  const exerciseName = useExerciseName()
  const weightInput = useRef<HTMLInputElement>(null)
  const isBodyweight = isBodyweightExercise(exerciseTypeId)

  /** Typing into either field clears the error it raised: the message must not outlive the fix. */
  function setWeight(value: string) {
    setWeightValue(value)
    setFormError(null)
    setWriteError(null)
  }

  function setReps(value: string) {
    setRepsValue(value)
    setFormError(null)
    setWriteError(null)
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
    setWriteError(null)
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
    setWriteError(null)

    let newSetId: string | undefined
    try {
      newSetId = await addSet(exerciseTypeId, result.values)
    } catch {
      // The fields are the only place these two numbers exist, so they are left exactly as typed
      // — clearing them here would destroy the set in the course of failing to save it.
      setWriteError(WRITE_FAILED)
      announce(t(WRITE_FAILED))
      return
    }

    stamp(newSetId)
    onLogged?.()
    ensurePersistentStorage()
    // The ordinal is what a lifter actually tracks mid-exercise, and it is the half of this
    // sentence that changes between otherwise identical sets.
    const earlierSets = sets.filter((entry) => entry.exerciseTypeId === exerciseTypeId)
    const logged = t('log.announceLogged', {
      exercise: exerciseName(exerciseTypeId),
      index: earlierSets.length + 1,
      load: formatLoad(exerciseTypeId, result.values.weight, unit, t('load.bodyweightTerm')),
      reps: t('session.repCount', { count: result.values.reps }),
    })
    // Measured the way `markRecords` marks the row, so the sentence and the tag cannot disagree.
    const prior = priorBests.get(exerciseTypeId) ?? null
    const kinds = prior === null ? [] : recordKinds({ exerciseTypeId, ...result.values }, bestOf(earlierSets, prior), prior)
    if (kinds.length === 0) announce(logged)
    else if (isEstimateOnly(kinds)) announce(`${logged} ${t('records.announceEstimate')}`)
    else if (isRepMaxOnly(kinds)) announce(`${logged} ${t('records.announceRepMax', { count: result.values.reps })}`)
    else announce(`${logged} ${t('records.announce')}`)
    setWeight('')
    setReps('')
  }

  /** A correction stamps the row it landed on, the same way logging a new set stamps its own. */
  async function handleEditSet(id: string, values: SetValues, setExerciseTypeId: string) {
    try {
      await updateSet(id, values)
    } catch {
      setWriteError(WRITE_FAILED)
      announce(t(WRITE_FAILED))
      return
    }
    stamp(id)
    announce(
      t('log.announceUpdated', {
        load: formatLoad(setExerciseTypeId, values.weight, unit, t('load.bodyweightTerm')),
        reps: t('session.repCount', { count: values.reps }),
      }),
    )
  }

  async function handleRemoveSet(id: string) {
    try {
      await removeSet(id)
    } catch {
      setWriteError(WRITE_FAILED)
      announce(t(WRITE_FAILED))
      return
    }
    announce(t('log.announceRemoved'))
  }

  return {
    exerciseTypeId,
    isBodyweight,
    weight,
    setWeight,
    reps,
    setReps,
    formError,
    writeError,
    weightInput,
    sessionRef,
    flashedSetId,
    announcement,
    /* The page announces things this hook knows nothing about — marking the selected exercise a
     * favourite — and two announcers on one screen is the one thing `LiveAnnouncer` forbids. */
    announce,
    selectExercise,
    selectAndFocus,
    handleSubmit,
    handleEditSet,
    handleRemoveSet,
  }
}
