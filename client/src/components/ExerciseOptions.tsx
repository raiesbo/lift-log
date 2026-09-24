import { useMemo } from 'react'
import type { ExerciseType } from '../types/workout'
import { equipmentKey, favoriteExercises, groupExercisesByMuscle, muscleKey } from '../lib/exerciseCatalog'
import { useAllExercises } from '../store/customExerciseStore'
import { useFavorites } from '../store/favoritesStore'
import { useExerciseName, useT } from '../store/localeStore'

/*
 * Only browsers with customizable select can style *part* of an option's text, which is what the
 * lighter-gray equipment suffix needs. Older engines predate `option` accepting elements at all and
 * would render just "Bench Press", silently dropping the equipment — so those get a plain label.
 */
const SUPPORTS_RICH_OPTIONS = typeof CSS !== 'undefined' && CSS.supports('appearance', 'base-select')

interface ExerciseOptionsProps {
  /** Ids to leave out — the routine editor uses this to enforce its no-duplicates rule. */
  exclude?: Set<string>
}

function ExerciseOptions({ exclude }: ExerciseOptionsProps) {
  const t = useT()
  const exerciseName = useExerciseName()
  const favorites = useFavorites()
  // The lifter's own exercises join their muscle's group after the catalog's, so browsing by muscle
  // stays complete; the list only changes when one is added, edited or removed.
  const exercises = useAllExercises()
  const groups = useMemo(() => [...groupExercisesByMuscle(exercises).entries()], [exercises])

  function options(exercises: ExerciseType[], keyPrefix = '') {
    return exercises.map((exercise) => {
      const equipment = ` · ${t(equipmentKey(exercise.equipment))}`
      return (
        <option key={`${keyPrefix}${exercise.id}`} value={exercise.id}>
          {SUPPORTS_RICH_OPTIONS ? (
            <>
              {exerciseName(exercise.id)}
              <span className="option-equipment">{equipment}</span>
            </>
          ) : (
            `${exerciseName(exercise.id)}${equipment}`
          )}
        </option>
      )
    })
  }

  /*
   * A favorite is listed twice — here and under its own muscle — because this group is a shortcut,
   * not a move: browsing by muscle has to stay complete. A native select resolves a duplicate value
   * to the *first* matching option, which is the one in this group, so nothing has to reconcile them.
   */
  const favorited = favoriteExercises(favorites).filter((exercise) => !exclude?.has(exercise.id))

  return (
    <>
      {favorited.length > 0 && (
        <optgroup label={t('exercises.favorites')}>{options(favorited, 'favorite-')}</optgroup>
      )}

      {groups.map(([group, exercises]) => {
        // An emptied optgroup would still render its label.
        const visible = exclude ? exercises.filter((exercise) => !exclude.has(exercise.id)) : exercises
        if (visible.length === 0) return null

        return (
          <optgroup key={group} label={t(muscleKey(group))}>
            {options(visible)}
          </optgroup>
        )
      })}
    </>
  )
}

export default ExerciseOptions
