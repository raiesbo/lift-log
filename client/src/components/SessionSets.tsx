import { useState } from 'react'
import { equipmentLabel, getExercise, isBodyweightExercise } from '../lib/exerciseCatalog'
import type { ExerciseGroup } from '../lib/groupSets'
import { formatLoad } from '../lib/load'
import { parseSetInput, weightInputValue, type SetValues } from '../lib/setInput'
import type { WorkoutSet } from '../types/workout'
import './SessionSets.css'

function RemoveIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6L9 17l-5-5" />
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

interface SetEditorProps {
  workoutSet: WorkoutSet
  isBodyweight: boolean
  onSave: (values: SetValues) => void
  onCancel: () => void
}

/**
 * The two numbers of a logged set, in place. Mounted under the set's own id so switching rows
 * re-seeds the draft rather than carrying the previous row's figures into this one.
 *
 * There is no confirmation and no dialog: correcting a set is as low-stakes as logging one, and
 * the row it replaces is the record of what it is correcting.
 */
function SetEditor({ workoutSet, isBodyweight, onSave, onCancel }: SetEditorProps) {
  const [weight, setWeight] = useState(() => weightInputValue(workoutSet.weight, isBodyweight))
  const [reps, setReps] = useState(() => String(workoutSet.reps))

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const values = parseSetInput(weight, reps, isBodyweight)
    // Leaves the editor open rather than discarding the draft: the fields are still the only
    // place the half-typed correction exists.
    if (values) onSave(values)
  }

  return (
    <form
      className="set-edit"
      onSubmit={handleSubmit}
      // Escape backs out of an edit the way a back gesture backs out of a page.
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
    >
      <input
        className="control set-edit-input"
        type="number"
        inputMode="decimal"
        min="0"
        step="0.5"
        placeholder="—"
        aria-label={isBodyweight ? 'Added weight in kilograms' : 'Weight in kilograms'}
        value={weight}
        onChange={(event) => setWeight(event.target.value)}
        required={!isBodyweight}
        autoFocus
      />
      <span className="set-edit-times" aria-hidden="true">
        ×
      </span>
      <input
        className="control set-edit-input"
        type="number"
        inputMode="numeric"
        min="1"
        step="1"
        placeholder="—"
        aria-label="Reps"
        value={reps}
        onChange={(event) => setReps(event.target.value)}
        required
      />
      <button type="submit" className="icon-button set-edit-confirm" aria-label="Save set">
        <CheckIcon />
      </button>
      <button type="button" className="icon-button" onClick={onCancel} aria-label="Cancel editing set">
        <RemoveIcon />
      </button>
    </form>
  )
}

interface SessionSetsProps {
  exerciseGroups: ExerciseGroup[]
  onRemoveSet?: (id: string) => void
  /**
   * Corrects a set in place. Optional like `onRemoveSet` — a caller that renders this list purely
   * as a readout can leave both off and get a plain, uneditable record.
   */
  onEditSet?: (id: string, values: SetValues) => void
  /** Reloads a group's exercise into whichever form the page in front of the list carries. */
  onSelectExercise?: (exerciseTypeId: string) => void
  highlightId?: string | null
}

function SessionSets({ exerciseGroups, onRemoveSet, onEditSet, onSelectExercise, highlightId }: SessionSetsProps) {
  const [editingId, setEditingId] = useState<string | null>(null)

  return (
    <div className="exercise-groups">
      {exerciseGroups.map((group) => {
        const equipment = equipmentLabel(group.exerciseTypeId)
        const isBodyweight = isBodyweightExercise(group.exerciseTypeId)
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
              {group.sets.map((workoutSet, index) => {
                const label = formatLoad(group.exerciseTypeId, workoutSet.weight)
                // Derived rather than trusted: the row being edited can be deleted from another
                // tab, and a stale id would leave the editor mounted over a set that is gone.
                const isEditing = editingId === workoutSet.id && !!onEditSet

                return (
                  <li key={workoutSet.id} className={workoutSet.id === highlightId ? 'is-new' : ''}>
                    <span className="set-badge">{index + 1}</span>

                    {isEditing ? (
                      <SetEditor
                        key={workoutSet.id}
                        workoutSet={workoutSet}
                        isBodyweight={isBodyweight}
                        onSave={(values) => {
                          onEditSet?.(workoutSet.id, values)
                          setEditingId(null)
                        }}
                        onCancel={() => setEditingId(null)}
                      />
                    ) : (
                      <>
                        {onEditSet ? (
                          /* The value is the control that changes it. A mistyped set costs what
                             the typo cost to make, with no second affordance to find first. */
                          <button
                            type="button"
                            className="set-value set-value-edit"
                            onClick={() => setEditingId(workoutSet.id)}
                            aria-label={`Edit set ${index + 1} of ${exerciseName(group.exerciseTypeId)}, ${label} by ${workoutSet.reps} reps`}
                          >
                            {label} × {workoutSet.reps}
                          </button>
                        ) : (
                          <span className="set-value">
                            {label} × {workoutSet.reps}
                          </span>
                        )}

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
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
          </article>
        )
      })}
    </div>
  )
}

export default SessionSets
