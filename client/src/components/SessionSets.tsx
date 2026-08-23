import { EXERCISE_CATALOG } from '../data/exercises'
import type { ExerciseGroup } from '../lib/groupSets'
import './SessionSets.css'

function RemoveIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

function exerciseName(id: string) {
  return EXERCISE_CATALOG.find((exercise) => exercise.id === id)?.name ?? 'Unknown exercise'
}

interface SessionSetsProps {
  exerciseGroups: ExerciseGroup[]
  onRemoveSet?: (id: string) => void
  highlightId?: string | null
}

function SessionSets({ exerciseGroups, onRemoveSet, highlightId }: SessionSetsProps) {
  return (
    <div className="exercise-groups">
      {exerciseGroups.map((group) => (
        <article key={group.exerciseTypeId} className="exercise-group">
          <h3>{exerciseName(group.exerciseTypeId)}</h3>
          <ul className="set-list">
            {group.sets.map((workoutSet, index) => (
              <li key={workoutSet.id} className={workoutSet.id === highlightId ? 'is-new' : ''}>
                <span className="set-badge">{index + 1}</span>
                <span className="set-value">
                  {workoutSet.weight}kg × {workoutSet.reps}
                </span>
                {onRemoveSet && (
                  <button
                    type="button"
                    className="set-remove"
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
      ))}
    </div>
  )
}

export default SessionSets
