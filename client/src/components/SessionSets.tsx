import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { equipmentKeyFor, isBodyweightExercise } from '../lib/exerciseCatalog'
import type { ExerciseGroup } from '../lib/groupSets'
import { formatLoad } from '../lib/load'
import { weightFieldLabel } from '../lib/fieldLabels'
import { markRecords, type PersonalBest } from '../lib/records'
import { validateSetInput, weightInputValue, type SetInputError, type SetValues } from '../lib/setInput'
import { weightStep, type WeightUnit } from '../lib/units'
import { useExerciseName, useT } from '../store/localeStore'
import { useSettingsStore } from '../store/settingsStore'
import type { WorkoutSet } from '../types/workout'
import { ChevronRightIcon, XIcon } from './icons'
import './SessionSets.css'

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
 * **Don't flatten this onto one line to save vertical space.** Fields beside actions forces every
 * control under the 40px floor, and it puts the cancel ✕ a few pixels above a remove ✕ of the same
 * glyph and class — one backs out of an edit, the other deletes a *different* set with no
 * confirmation. The labels matter for the same reason: a bare box loses the unit and the field
 * name that the row it replaced was carrying.
 */
function SetEditor({ workoutSet, isBodyweight, unit, onSave, onCancel }: SetEditorProps) {
  const t = useT()
  const [weight, setWeight] = useState(() => weightInputValue(workoutSet.weight, isBodyweight, unit))
  const [reps, setReps] = useState(() => String(workoutSet.reps))
  const [error, setError] = useState<SetInputError | null>(null)
  // Generated rather than fixed: this editor can be open on a row while the page's own log form
  // is on screen with an error of its own, and two elements answering to one id is a silent
  // mis-association rather than a visible bug.
  const errorId = useId()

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
      // The product validates, not the platform — see `validateSetInput`.
      noValidate
      onSubmit={handleSubmit}
      // Escape backs out of an edit the way a back gesture backs out of a page.
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
    >
      <div className="set-edit-fields">
        <label className="set-edit-field">
          <span className="stencil field-label">{weightFieldLabel(t, isBodyweight, unit)}</span>
          <input
            className="control"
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
            aria-describedby={error?.field === 'weight' ? errorId : undefined}
            autoFocus
          />
        </label>

        <label className="set-edit-field">
          <span className="stencil field-label">{t('session.reps')}</span>
          <input
            className="control"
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
            aria-describedby={error?.field === 'reps' ? errorId : undefined}
          />
        </label>
      </div>

      {error && (
        <p className="field-error" role="alert" id={errorId}>
          {t(error.messageKey)}
        </p>
      )}

      <div className="set-edit-actions">
        <button type="submit" className="btn is-primary set-edit-save">
          {t('session.save')}
        </button>
        <button type="button" className="btn is-quiet" onClick={onCancel}>
          {t('session.cancel')}
        </button>
      </div>
    </form>
  )
}

/**
 * A set that beat everything before it. Filled signal, because a record is state — the one fact
 * about this row the lifter did not already know when they typed it. The abbreviation is hidden
 * from a screen reader, which would spell it out letter by letter, in favour of the phrase.
 */
function RecordTag() {
  const t = useT()
  return (
    <span className="record-tag">
      <span aria-hidden="true">{t('records.tag')}</span>
      <span className="sr-only">{t('records.tagLabel')}</span>
    </span>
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
   * The caller decides membership, and must only ever include an exercise whose routine
   * prescribed a set count it has now met. "Finished" has no meaning without a prescription —
   * inferring it from a single logged set would fold a group the moment it opened.
   */
  completedExerciseIds?: string[]
  /**
   * What each exercise had to beat on earlier days, which marks the sets that did. An exercise
   * absent from the map, or mapped to `null`, is marked nowhere — see `markRecords`.
   */
  priorBests?: ReadonlyMap<string, PersonalBest | null>
}

function SessionSets({
  exerciseGroups,
  onRemoveSet,
  onEditSet,
  onSelectExercise,
  highlightId,
  completedExerciseIds,
  priorBests,
}: SessionSetsProps) {
  const t = useT()
  const exerciseName = useExerciseName()
  const bodyweightTerm = t('load.bodyweightTerm')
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
   * Closing the editor hands focus back to the figure that opened it; without this it lands on
   * `<body>`, i.e. the top of the document, after correcting set 3 of 18. A ref rather than
   * state, so the effect is a plain read and not a second render.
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
        const equipment = equipmentKeyFor(group.exerciseTypeId)
        const isBodyweight = isBodyweightExercise(group.exerciseTypeId)
          // A stamped row inside a folded group would be a confirmation nobody sees, so the
          // group holding the new set is always open regardless of what the caller marked done.
          const holdsHighlight = !!highlightId && group.sets.some((entry) => entry.id === highlightId)
          const foldable = completed.has(group.exerciseTypeId)
          const open = !foldable || expandedIds.has(group.exerciseTypeId) || holdsHighlight
          const best = foldable ? topSet(group.sets) : null
          const records = markRecords(group.sets, priorBests?.get(group.exerciseTypeId) ?? null)

          return (
          <article key={group.exerciseTypeId} className="exercise-group">
            <h3 className={onSelectExercise ? 'is-selectable' : ''}>
              {onSelectExercise ? (
                <button
                  type="button"
                  className="exercise-group-select"
                  onClick={() => onSelectExercise(group.exerciseTypeId)}
                >
                  {exerciseName(group.exerciseTypeId)}
                  {equipment && <span className="equipment-badge">{t(equipment)}</span>}
                  <ChevronRightIcon />
                </button>
              ) : (
                <>
                  {exerciseName(group.exerciseTypeId)}
                  {equipment && <span className="equipment-badge">{t(equipment)}</span>}
                </>
              )}
            </h3>

            {foldable && best && (
              /* Rendered open or folded, so the fold is a toggle rather than a one-way door. */
              <button
                type="button"
                className="exercise-group-fold"
                aria-expanded={open}
                /* Names the exercise the visible line omits. No "show"/"hide" — `aria-expanded`
                   carries the state, and a label repeating it is read twice. */
                aria-label={t('session.groupSummary', {
                  exercise: exerciseName(group.exerciseTypeId),
                  sets: t('session.setCount', { count: group.sets.length }),
                  load: formatLoad(group.exerciseTypeId, best.weight, unit, bodyweightTerm),
                  reps: t('session.repCount', { count: best.reps }),
                })}
                onClick={() => toggleGroup(group.exerciseTypeId)}
              >
                <span className="tabular">{t('session.setCount', { count: group.sets.length })}</span>
                <span className="exercise-group-best">
                  · {t('session.topSet', { load: formatLoad(group.exerciseTypeId, best.weight, unit, bodyweightTerm) })}{' '}
                  × {best.reps}
                </span>
                {/* A folded group must not hide that it holds a record. */}
                {records.size > 0 && <RecordTag />}
                <ChevronRightIcon />
              </button>
            )}

            {open && (
            <ul className="set-list">
              {group.sets.map((workoutSet, index) => {
                const label = formatLoad(group.exerciseTypeId, workoutSet.weight, unit, bodyweightTerm)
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
                          <button
                            type="button"
                            className="set-value set-value-edit"
                            ref={(node) => {
                              if (node) triggers.current.set(workoutSet.id, node)
                              else triggers.current.delete(workoutSet.id)
                            }}
                            onClick={() => setEditingId(workoutSet.id)}
                            aria-label={t('session.editSet', {
                              index: index + 1,
                              exercise: exerciseName(group.exerciseTypeId),
                              load: label,
                              reps: t('session.repCount', { count: workoutSet.reps }),
                            })}
                          >
                            {label} × {workoutSet.reps}
                          </button>
                        ) : (
                          <span className="set-value">
                            {label} × {workoutSet.reps}
                          </span>
                        )}

                        {records.has(workoutSet.id) && <RecordTag />}

                        {onRemoveSet && (
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => onRemoveSet(workoutSet.id)}
                            aria-label={t('session.removeSet', {
                              index: index + 1,
                              exercise: exerciseName(group.exerciseTypeId),
                            })}
                          >
                            <XIcon />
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
