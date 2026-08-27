import { EQUIPMENT_LABELS, groupExercisesByMuscle, MUSCLE_GROUP_LABELS } from '../lib/exerciseCatalog'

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
  return (
    <>
      {CATALOG_GROUPS.map(([group, exercises]) => {
        // An emptied optgroup would still render its label.
        const visible = exclude ? exercises.filter((exercise) => !exclude.has(exercise.id)) : exercises
        if (visible.length === 0) return null

        return (
          <optgroup key={group} label={MUSCLE_GROUP_LABELS[group]}>
            {visible.map((exercise) => {
              const equipment = ` · ${EQUIPMENT_LABELS[exercise.equipment]}`
              return (
                <option key={exercise.id} value={exercise.id}>
                  {SUPPORTS_RICH_OPTIONS ? (
                    <>
                      {exercise.name}
                      <span className="option-equipment">{equipment}</span>
                    </>
                  ) : (
                    `${exercise.name}${equipment}`
                  )}
                </option>
              )
            })}
          </optgroup>
        )
      })}
    </>
  )
}

export default ExerciseOptions
