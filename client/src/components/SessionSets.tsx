import { equipmentLabel, getExercise } from '../lib/exerciseCatalog'
import type { ExerciseGroup } from '../lib/groupSets'
import { formatLoad } from '../lib/load'
import './SessionSets.css'

function RemoveIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

function exerciseName(id: string) {
  return getExercise(id)?.name ?? 'Unknown exercise'
}

interface SessionSetsProps {
  exerciseGroups: ExerciseGroup[]
  onRemoveSet?: (id: string) => void
  /**
   * Reloads a group's exercise into the log form. Omitted on the History page, where the same
   * list is a record of a past day rather than a rack you are still standing at — so the section
   * mark stays a plain heading there, exactly as `onRemoveSet` leaves the rows unremovable.
   */
  onSelectExercise?: (exerciseTypeId: string) => void
  highlightId?: string | null
}

function SessionSets({ exerciseGroups, onRemoveSet, onSelectExercise, highlightId }: SessionSetsProps) {
  return (
    <div className="exercise-groups">
      {exerciseGroups.map((group) => {
        const equipment = equipmentLabel(group.exerciseTypeId)
        return (
          <article key={group.exerciseTypeId} className="exercise-group">
            <h3 className={onSelectExercise ? 'is-selectable' : ''}>
              {onSelectExercise ? (
                /* Alternating between two exercises is the common shape of a session, and the
                   second half of that alternation is already named on this page — so it is the
                   shortest way back to it, rather than 83 entries of dropdown. */
                <button
                  type="button"
                  className="exercise-group-select"
                  onClick={() => onSelectExercise(group.exerciseTypeId)}
                >
                  {exerciseName(group.exerciseTypeId)}
                  {equipment && <span className="equipment-badge">{equipment}</span>}
                  <ChevronIcon />
                </button>
              ) : (
                <>
                  {exerciseName(group.exerciseTypeId)}
                  {equipment && <span className="equipment-badge">{equipment}</span>}
                </>
              )}
            </h3>
            <ul className="set-list">
              {group.sets.map((workoutSet, index) => (
                <li key={workoutSet.id} className={workoutSet.id === highlightId ? 'is-new' : ''}>
                  <span className="set-badge">{index + 1}</span>
                  <span className="set-value">
                    {formatLoad(group.exerciseTypeId, workoutSet.weight)} × {workoutSet.reps}
                  </span>
                  {onRemoveSet && (
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => onRemoveSet(workoutSet.id)}
                      aria-label={`Remove set ${index + 1} of ${exerciseName(group.exerciseTypeId)}`}
                    >
                      <RemoveIcon />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </article>
        )
      })}
    </div>
  )
}

export default SessionSets
