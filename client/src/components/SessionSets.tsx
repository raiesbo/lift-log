import { useEffect, useMemo, useRef, useState } from 'react'
import { equipmentLabel, getExercise, isBodyweightExercise } from '../lib/exerciseCatalog'
import type { ExerciseGroup } from '../lib/groupSets'
import { formatLoad } from '../lib/load'
import { validateSetInput, weightFieldLabel, weightInputValue, type SetInputError, type SetValues } from '../lib/setInput'
import { weightStep, type WeightUnit } from '../lib/units'
import { useSettingsStore } from '../store/settingsStore'
import type { WorkoutSet } from '../types/workout'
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

interface SetEditorProps {
  workoutSet: WorkoutSet
  isBodyweight: boolean
  unit: WeightUnit
  onSave: (values: SetValues) => void
  onCancel: () => void
}

/**
 * The two numbers of a logged set, in place. Mounted under the set's own id so switching rows
 * re-seeds the draft rather than carrying the previous row's figures into this one.
 *
 * Two decisions here are load-bearing and were both bought the hard way:
 *
 * **The fields are labelled and the actions are named.** The first cut was two bare number
 * boxes, a `×`, a ✓ and a ✕ — which is the default inline-edit pattern of every CRUD table on
 * the web, and inside this world it also meant the row you were correcting lost its unit and
 * both its field names. Which box was weight was pure recall from the row that had just
 * vanished.
 *
 * **The actions sit on their own line.** Squeezing them beside the fields is what forced them
 * to 32px, and it put the cancel ✕ five pixels above a remove ✕ of the same glyph, colour and
 * class — one backing out of an edit, the other permanently deleting a *different* set with no
 * confirmation. Stacking buys every control 40px and puts the whole width between abort and
 * destroy.
 */
function SetEditor({ workoutSet, isBodyweight, unit, onSave, onCancel }: SetEditorProps) {
  const [weight, setWeight] = useState(() => weightInputValue(workoutSet.weight, isBodyweight, unit))
  const [reps, setReps] = useState(() => String(workoutSet.reps))
  const [error, setError] = useState<SetInputError | null>(null)

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const result = validateSetInput(weight, reps, isBodyweight, unit)
    // Leaves the editor open rather than discarding the draft: the fields are still the only
    // place the half-typed correction exists.
    if (result.error) {
      setError(result.error)
      return
    }
    onSave(result.values)
  }

  return (
    <form
      className="set-edit"
      /*
       * The product validates, not the platform. A native constraint bubble is unstyled OS
       * chrome rendered inside a placard, and `validateSetInput` is already the single gate
       * every other form goes through.
       */
      noValidate
      onSubmit={handleSubmit}
      // Escape backs out of an edit the way a back gesture backs out of a page.
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
    >
      <div className="set-edit-fields">
        <label className="set-edit-field">
          <span className="stencil field-label">{weightFieldLabel(isBodyweight, unit)}</span>
          <input
            className="control set-edit-input"
            type="number"
            inputMode="decimal"
            min="0"
            step={weightStep(unit)}
            placeholder="—"
            value={weight}
            onChange={(event) => {
              setWeight(event.target.value)
              setError(null)
            }}
            aria-invalid={error?.field === 'weight' || undefined}
            autoFocus
          />
        </label>

        <label className="set-edit-field">
          <span className="stencil field-label">Reps</span>
          <input
            className="control set-edit-input"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            placeholder="—"
            value={reps}
            onChange={(event) => {
              setReps(event.target.value)
              setError(null)
            }}
            aria-invalid={error?.field === 'reps' || undefined}
          />
        </label>
      </div>

      {error && (
        <p className="set-edit-error" role="alert">
          {error.message}
        </p>
      )}

      <div className="set-edit-actions">
        <button type="submit" className="btn is-primary set-edit-save">
          Save
        </button>
        <button type="button" className="btn is-quiet" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

/** The set a finished exercise is remembered by: heaviest, and on a tie the longest. */
function topSet(sets: WorkoutSet[]): WorkoutSet {
  return sets.reduce((best, candidate) =>
    candidate.weight > best.weight || (candidate.weight === best.weight && candidate.reps > best.reps)
      ? candidate
      : best,
  )
}

interface SessionSetsProps {
  exerciseGroups: ExerciseGroup[]
  onRemoveSet?: (id: string) => void
  /**
   * Corrects a set in place. Optional like `onRemoveSet` — a caller that renders this list purely
   * as a readout can leave both off and get a plain, uneditable record.
   */
  onEditSet?: (id: string, values: SetValues, exerciseTypeId: string) => void
  /** Reloads a group's exercise into whichever form the page in front of the list carries. */
  onSelectExercise?: (exerciseTypeId: string) => void
  highlightId?: string | null
  /**
   * Exercises whose prescription the session has satisfied, which fold to a summary line.
   *
   * The list is the only unbounded thing on the Log page — it grows all session while the form
   * above and the plan below stay fixed — so everything past it recedes exactly as the session
   * gets long. Folding what is finished bounds it without hiding anything: the summary still
   * carries the count and the top set, and one tap brings the rows back.
   *
   * The caller decides membership, and deliberately only ever includes an exercise whose routine
   * prescribed a set count it has now met. "Finished" has no meaning without a prescription —
   * inferring it from a single logged set would fold a group the moment it opened.
   */
  completedExerciseIds?: string[]
}

function SessionSets({
  exerciseGroups,
  onRemoveSet,
  onEditSet,
  onSelectExercise,
  highlightId,
  completedExerciseIds,
}: SessionSetsProps) {
  const completed = useMemo(() => new Set(completedExerciseIds ?? []), [completedExerciseIds])
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(() => new Set())

  function toggleGroup(exerciseTypeId: string) {
    setExpandedIds((current) => {
      const next = new Set(current)
      if (!next.delete(exerciseTypeId)) next.add(exerciseTypeId)
      return next
    })
  }

  // Subscribed, not read once: the drawer changes this over the top of a live page.
  const unit = useSettingsStore((state) => state.unit)
  const [editingId, setEditingId] = useState<string | null>(null)
  const triggers = useRef(new Map<string, HTMLButtonElement>())
  const returnFocusTo = useRef<string | null>(null)

  /*
   * Closing the editor used to drop focus on `<body>`, which returned a keyboard or switch user
   * to the top of the document after correcting set 3 of 18. The figure that opened the editor
   * is the right place to land — it is where the eye already is, and it carries the full label.
   * A ref rather than state, so this is a plain read in the effect and not a second render.
   */
  useEffect(() => {
    if (editingId !== null) return
    const id = returnFocusTo.current
    if (!id) return
    returnFocusTo.current = null
    triggers.current.get(id)?.focus()
  }, [editingId])

  function closeEditor(id: string) {
    returnFocusTo.current = id
    setEditingId(null)
  }

  return (
    <div className="exercise-groups">
      {exerciseGroups.map((group) => {
        const equipment = equipmentLabel(group.exerciseTypeId)
        const isBodyweight = isBodyweightExercise(group.exerciseTypeId)
          // A stamped row inside a folded group would be a confirmation nobody sees, so the
          // group holding the new set is always open regardless of what the caller marked done.
          const holdsHighlight = !!highlightId && group.sets.some((entry) => entry.id === highlightId)
          const foldable = completed.has(group.exerciseTypeId)
          const open = !foldable || expandedIds.has(group.exerciseTypeId) || holdsHighlight
          const best = foldable ? topSet(group.sets) : null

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

            {foldable && best && (
              /* Always rendered for a finished exercise, open or folded, so the fold is a real
                 toggle rather than a one-way door — and so the count and the top set stay on
                 screen either way. */
              <button
                type="button"
                className="exercise-group-fold"
                aria-expanded={open}
                /* Names the exercise the visible line omits, and says "by" where the line draws
                   a multiplication sign. No "show"/"hide": `aria-expanded` already carries the
                   state, and a label that repeats it is read twice. */
                aria-label={`${exerciseName(group.exerciseTypeId)}, ${group.sets.length === 1 ? '1 set' : `${group.sets.length} sets`}, top ${formatLoad(group.exerciseTypeId, best.weight, unit)} by ${best.reps} reps`}
                onClick={() => toggleGroup(group.exerciseTypeId)}
              >
                <span className="tabular">
                  {group.sets.length === 1 ? '1 set' : `${group.sets.length} sets`}
                </span>
                <span className="exercise-group-best">
                  · top {formatLoad(group.exerciseTypeId, best.weight, unit)} × {best.reps}
                </span>
                <ChevronIcon />
              </button>
            )}

            {open && (
            <ul className="set-list">
              {group.sets.map((workoutSet, index) => {
                const label = formatLoad(group.exerciseTypeId, workoutSet.weight, unit)
                // Derived rather than trusted: the row being edited can be deleted from another
                // tab, and a stale id would leave the editor mounted over a set that is gone.
                const isEditing = editingId === workoutSet.id && !!onEditSet

                return (
                  <li
                    key={workoutSet.id}
                    data-set-id={workoutSet.id}
                    className={`${workoutSet.id === highlightId ? 'is-new' : ''}${isEditing ? ' is-editing' : ''}`.trim()}
                  >
                    <span className="set-badge">{index + 1}</span>

                    {isEditing ? (
                      <SetEditor
                        key={workoutSet.id}
                        workoutSet={workoutSet}
                        isBodyweight={isBodyweight}
                        unit={unit}
                        onSave={(values) => {
                          onEditSet?.(workoutSet.id, values, group.exerciseTypeId)
                          closeEditor(workoutSet.id)
                        }}
                        onCancel={() => closeEditor(workoutSet.id)}
                      />
                    ) : (
                      <>
                        {onEditSet ? (
                          /* The value is the control that changes it. A mistyped set costs what
                             the typo cost to make, with no second affordance to find first. */
                          <button
                            type="button"
                            className="set-value set-value-edit"
                            ref={(node) => {
                              if (node) triggers.current.set(workoutSet.id, node)
                              else triggers.current.delete(workoutSet.id)
                            }}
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
            )}
          </article>
        )
      })}
    </div>
  )
}

export default SessionSets
