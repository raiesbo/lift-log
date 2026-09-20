import type { ReactNode } from 'react'
import { equipmentKeyFor } from '../lib/exerciseCatalog'
import { useExerciseName, useT } from '../store/localeStore'
import ExerciseImage from './ExerciseImage'
import { ChevronRightIcon } from './icons'
import './RoutineRow.css'

interface RoutineRowProps {
  name: string
  /** The one-line summary under the name — what the routine trains. */
  meta: string
  exerciseTypeIds: string[]
  action: ReactNode
  /** Optional controls under the exercise list, for anything rarer than `action`. */
  footer?: ReactNode
}

/**
 * One row of the Plan page's routine list — a disclosure whose summary is the name and whose body
 * is the exercises, so the list reads at a glance and still shows what's in a routine without a
 * navigation.
 *
 * `action` renders outside the `<details>` on purpose — a button inside `<summary>` toggles the
 * disclosure on click as well as firing, and swallowing that needs a handler on every action.
 */
function RoutineRow({ name, meta, exerciseTypeIds, action, footer }: RoutineRowProps) {
  const t = useT()
  const exerciseName = useExerciseName()

  return (
    <li className="routine-row">
      <details>
        <summary className="routine-row-summary">
          <ChevronRightIcon size={16} />
          <span className="routine-row-text">
            <span className="routine-row-name">{name}</span>
            <span className="routine-row-meta">{meta}</span>
          </span>
          {exerciseTypeIds.length > 0 && <span className="routine-row-count">{exerciseTypeIds.length}</span>}
        </summary>

        <div className="routine-row-body">
          {exerciseTypeIds.length > 0 && (
            <ol className="routine-row-exercises">
              {exerciseTypeIds.map((exerciseTypeId) => {
                const equipment = equipmentKeyFor(exerciseTypeId)
                return (
                  <li key={exerciseTypeId}>
                    <ExerciseImage exerciseTypeId={exerciseTypeId} />
                    <span className="routine-row-exercise-name">
                      {exerciseName(exerciseTypeId)}
                      {equipment && <span className="equipment-badge">{t(equipment)}</span>}
                    </span>
                  </li>
                )
              })}
            </ol>
          )}
          {footer}
        </div>
      </details>

      {action}
    </li>
  )
}

export default RoutineRow
