import type { ExerciseType } from '../types/workout'
import { equipmentKey, favoriteExercises, groupExercisesByMuscle, muscleKey } from '../lib/exerciseCatalog'
import { useFavorites } from '../store/favoritesStore'
import { useExerciseName, useT } from '../store/localeStore'

// The catalog is a static module-level array, so the grouping is computed once here rather than
// re-memoised in every component that renders the list.
const CATALOG_GROUPS = [...groupExercisesByMuscle().entries()]

/*
 * Only browsers with customizable select can style *part* of an option's text, which is what the
 * lighter-gray equipment suffix needs. Everywhere else we emit the label as one plain text node.
 *
 * That split isn't just cosmetic. The pre-2025 content model for `option` was "Text" — no element
 * children at all — and while the current HTML spec now permits phrasing content (and builds the
 * option's label from *descendant* text), older engines predate both changes. Emitting a `<span>`
 * there risks the option rendering as just "Bench Press" with the equipment silently dropped, so
 * on those engines we don't emit one.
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

      {CATALOG_GROUPS.map(([group, exercises]) => {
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
