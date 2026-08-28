import type { ReactNode } from 'react'
import { equipmentLabel, exerciseName } from '../lib/exerciseCatalog'
import ExerciseImage from './ExerciseImage'
import './RoutineRow.css'

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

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
  return (
    <li className="routine-row">
      <details>
        <summary className="routine-row-summary">
          <ChevronIcon />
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
                const equipment = equipmentLabel(exerciseTypeId)
                return (
                  <li key={exerciseTypeId}>
                    <ExerciseImage exerciseTypeId={exerciseTypeId} />
                    <span className="routine-row-exercise-name">
                      {exerciseName(exerciseTypeId)}
                      {equipment && <span className="equipment-badge">{equipment}</span>}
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
