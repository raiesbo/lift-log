import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import ExerciseImage from '../components/ExerciseImage'
import ExerciseOptions from '../components/ExerciseOptions'
import { equipmentLabel, getExercise, isBodyweightExercise } from '../lib/exerciseCatalog'
import { weightFieldLabel } from '../lib/setInput'
import { formatNumber, toDisplayWeight, toStoredWeight, weightStep } from '../lib/units'
import { usePlanStore, type RoutineTargetField } from '../store/planStore'
import { useSettingsStore } from '../store/settingsStore'
import type { RoutineExercise } from '../types/workout'
import './RoutineEditor.css'

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}

function UpIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 15l-6-6-6 6" />
    </svg>
  )
}

function DownIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function RemoveIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

function EmptyStateIcon() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
    </svg>
  )
}

function exerciseName(id: string) {
  return getExercise(id)?.name ?? 'Unknown exercise'
}

interface TargetFieldProps {
  ariaLabel: string
  /** In the unit shown, already converted. Blank means this set prescribes no number here. */
  value: string
  step: number
  min: number
  onCommit: (raw: string) => void
}

/**
 * One number on one prescribed set. Committed on blur and Enter rather than on every keystroke —
 * the same contract the name field above uses, because a number typed digit by digit would
 * otherwise write "1", then "12", then "125" as three separate prescriptions.
 *
 * Blank is a first-class value: clearing the field removes that number while keeping the set, so
 * "a fourth set, weight unspecified" stays expressible.
 *
 * The visible column heading names the field; repeating a label on every row of a five-set
 * prescription would be ten labels for two columns. Screen readers get the per-row name.
 */
function TargetField({ ariaLabel, value, step, min, onCommit }: TargetFieldProps) {
  const [draft, setDraft] = useState(value)

  return (
    <input
      className="control routine-target-input"
      type="number"
      inputMode="decimal"
      min={min}
      step={step}
      placeholder="—"
      aria-label={ariaLabel}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => onCommit(draft)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          event.currentTarget.blur()
        }
      }}
    />
  )
}

function RoutineEditor() {
  const { routineId } = useParams<{ routineId: string }>()
  const navigate = useNavigate()

  const {
    routines,
    plannedDays,
    loaded,
    loadPlan,
    renameRoutine,
    deleteRoutine,
    addRoutineExercise,
    removeRoutineExercise,
    moveRoutineExercise,
    addRoutineTargetSet,
    removeRoutineTargetSet,
    setRoutineTargetField,
  } = usePlanStore(
    useShallow((state) => ({
      routines: state.routines,
      plannedDays: state.plannedDays,
      loaded: state.loaded,
      loadPlan: state.loadPlan,
      renameRoutine: state.renameRoutine,
      deleteRoutine: state.deleteRoutine,
      addRoutineExercise: state.addRoutineExercise,
      removeRoutineExercise: state.removeRoutineExercise,
      moveRoutineExercise: state.moveRoutineExercise,
      addRoutineTargetSet: state.addRoutineTargetSet,
      removeRoutineTargetSet: state.removeRoutineTargetSet,
      setRoutineTargetField: state.setRoutineTargetField,
    })),
  )
  const unit = useSettingsStore((state) => state.unit)

  const routine = routines.find((entry) => entry.id === routineId)
  const [nameDraft, setNameDraft] = useState('')
  const [armedDelete, setArmedDelete] = useState(false)
  // Reordering re-renders the row, so focus has to be restored or walking an item up the list
  // costs a re-aim per step.
  const pendingFocus = useRef<string | null>(null)

  useEffect(() => {
    loadPlan()
  }, [loadPlan])

  // Only on first load or when navigating to a different routine — re-syncing on every change
  // would fight the user's typing.
  const seededId = useRef<string | null>(null)
  useEffect(() => {
    if (!routine || seededId.current === routine.id) return
    seededId.current = routine.id
    setNameDraft(routine.name)
  }, [routine])

  useEffect(() => {
    if (!pendingFocus.current) return
    document.querySelector<HTMLElement>(`[data-move="${pendingFocus.current}"]`)?.focus()
    pendingFocus.current = null
  })

  // The name is the one field that isn't written on change, and removing a focused input from the
  // DOM fires no `blur` — so a back gesture mid-edit would drop it. Flush on unmount instead.
  // Kept in a ref so the unmount cleanup can read the latest draft without re-running.
  const flushName = useRef(() => {})
  useEffect(() => {
    flushName.current = () => {
      const next = nameDraft.trim()
      if (routine && next && next !== routine.name) renameRoutine(routine.id, next)
    }
  })
  useEffect(() => () => flushName.current(), [])

  const addedIds = useMemo(
    () => new Set(routine?.exercises.map((entry) => entry.exerciseTypeId) ?? []),
    [routine],
  )

  const plannedCount = plannedDays.filter((day) => day.routineId === routineId).length

  if (!routineId) return null

  if (loaded && !routine) {
    return (
      <main className="page">
        <Link to="/plan" className="back-link">
          <BackIcon />
          Plan
        </Link>
        <div className="placard">
          <div className="empty">
            <EmptyStateIcon />
            <p>This routine couldn&apos;t be found — it may have been deleted.</p>
          </div>
        </div>
      </main>
    )
  }

  if (!routine) return null

  async function handleMove(index: number, direction: -1 | 1) {
    const entry = routine!.exercises[index]
    const to = index + direction
    // The pressed button becomes disabled at either end, and focusing a disabled control is a
    // no-op — hand focus to the opposite arrow instead of dropping it.
    const willDisable = direction === -1 ? to === 0 : to === routine!.exercises.length - 1
    pendingFocus.current = `${entry.exerciseTypeId}:${willDisable ? -direction : direction}`
    await moveRoutineExercise(routine!.id, index, to)
  }

  /**
   * A blank field clears that number while keeping the set. Anything unreadable is rejected
   * without writing — the field snaps back on the next render, because its draft is keyed on the
   * stored value.
   */
  function commitTarget(entry: RoutineExercise, index: number, field: RoutineTargetField, raw: string) {
    const write = (value: number | undefined) =>
      setRoutineTargetField(routine!.id, entry.exerciseTypeId, index, field, value)

    const text = raw.trim()
    if (text === '') {
      if (entry.targets?.[index]?.[field] !== undefined) write(undefined)
      return
    }

    const typed = Number(text)
    if (!Number.isFinite(typed)) return

    if (field === 'weight') {
      if (typed < 0) return
      write(toStoredWeight(typed, unit))
      return
    }

    if (!Number.isInteger(typed) || typed <= 0) return
    write(typed)
  }

  async function handleDelete() {
    setArmedDelete(false)
    await deleteRoutine(routine!.id)
    navigate('/plan')
  }

  return (
    <main className="page">
      <div className="page-head">
        <Link to="/plan" className="back-link">
          <BackIcon />
          Plan
        </Link>
      </div>

      {/* Name and exercises are one editing unit; they sit tighter than the page's interval. */}
      <div className="page-group">
        <section className="placard">
          <label className="routine-name-field">
            Name
            <input
              className="control"
              type="text"
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              onBlur={() => {
                const next = nameDraft.trim()
                if (!next) {
                  setNameDraft(routine.name)
                  return
                }
                if (next !== routine.name) renameRoutine(routine.id, next)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  event.currentTarget.blur()
                }
              }}
            />
          </label>
        </section>

        <section className="placard">
          <h2>Exercises</h2>

          {routine.exercises.length === 0 ? (
            <div className="empty">
              <EmptyStateIcon />
              <p>No exercises yet — add the first one below, in the order you&apos;ll train them.</p>
            </div>
          ) : (
            <>
            <p className="setting-hint routine-targets-hint">
              Targets are optional. Add sets to an exercise and the log form arrives pre-filled on
              the day you train it, one set at a time — so reps can differ set to set.
            </p>
            <ol className="routine-exercise-list">
              {routine.exercises.map((entry, index) => {
                const equipment = equipmentLabel(entry.exerciseTypeId)
                const isBodyweight = isBodyweightExercise(entry.exerciseTypeId)
                const targets = entry.targets ?? []
                const name = exerciseName(entry.exerciseTypeId)
                return (
                  <li key={entry.exerciseTypeId}>
                    <div className="routine-exercise-head">
                    <span className="routine-exercise-index">{index + 1}</span>
                    <ExerciseImage exerciseTypeId={entry.exerciseTypeId} />
                    <span className="routine-exercise-name">
                      {exerciseName(entry.exerciseTypeId)}
                      {equipment && <span className="equipment-badge">{equipment}</span>}
                    </span>

                    </div>

                    {/* Up/down rather than drag-and-drop — touch never fires HTML5 `dragstart`. */}
                    <span className="routine-exercise-actions">
                      <button
                        type="button"
                        className="icon-button"
                        data-move={`${entry.exerciseTypeId}:-1`}
                        disabled={index === 0}
                        onClick={() => handleMove(index, -1)}
                        aria-label={`Move ${exerciseName(entry.exerciseTypeId)} up`}
                      >
                        <UpIcon />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        data-move={`${entry.exerciseTypeId}:1`}
                        disabled={index === routine.exercises.length - 1}
                        onClick={() => handleMove(index, 1)}
                        aria-label={`Move ${exerciseName(entry.exerciseTypeId)} down`}
                      >
                        <DownIcon />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => removeRoutineExercise(routine.id, entry.exerciseTypeId)}
                        aria-label={`Remove ${exerciseName(entry.exerciseTypeId)}`}
                      >
                        <RemoveIcon />
                      </button>
                    </span>

                    {/*
                      Nothing until asked. Three empty boxes on every exercise is a lot of chrome
                      for a feature most routines leave blank, so an unprescribed exercise shows
                      only the button — and a prescribed one shows exactly its sets.
                    */}
                    <div className="routine-targets">
                      {targets.length > 0 && (
                        <ol className="routine-target-list">
                          <li className="routine-target-head" aria-hidden="true">
                            <span className="routine-target-index" />
                            <span className="stencil field-label">Reps</span>
                            <span className="stencil field-label">{weightFieldLabel(isBodyweight, unit)}</span>
                            <span className="routine-target-spacer" />
                          </li>

                          {targets.map((target, targetIndex) => (
                            <li key={targetIndex} className="routine-target-row">
                              <span className="routine-target-index">{targetIndex + 1}</span>
                              <TargetField
                                key={`reps:${target.reps ?? ''}`}
                                ariaLabel={`${name}, set ${targetIndex + 1} reps`}
                                value={target.reps === undefined ? '' : String(target.reps)}
                                step={1}
                                min={1}
                                onCommit={(raw) => commitTarget(entry, targetIndex, 'reps', raw)}
                              />
                              <TargetField
                                key={`weight:${target.weight ?? ''}:${unit}`}
                                ariaLabel={`${name}, set ${targetIndex + 1} weight in ${unit}`}
                                value={target.weight === undefined ? '' : formatNumber(toDisplayWeight(target.weight, unit))}
                                step={weightStep(unit)}
                                min={0}
                                onCommit={(raw) => commitTarget(entry, targetIndex, 'weight', raw)}
                              />
                              <button
                                type="button"
                                className="icon-button"
                                onClick={() => removeRoutineTargetSet(routine.id, entry.exerciseTypeId, targetIndex)}
                                aria-label={`Remove set ${targetIndex + 1} of ${name}`}
                              >
                                <RemoveIcon />
                              </button>
                            </li>
                          ))}
                        </ol>
                      )}

                      <button
                        type="button"
                        className="btn is-quiet routine-target-add"
                        onClick={() => addRoutineTargetSet(routine.id, entry.exerciseTypeId)}
                      >
                        <PlusIcon />
                        Add set
                      </button>
                    </div>
                  </li>
                )
              })}
            </ol>
            </>
          )}

          {/* Adds on change: behind an "Add" button, a real default selection would add whatever showed. */}
          <label className="routine-add-field placard-footer">
            Add an exercise
            <select
              className="control exercise-select"
              value=""
              onChange={(event) => {
                if (event.target.value) addRoutineExercise(routine.id, event.target.value)
              }}
            >
              <option value="" disabled>
                Choose an exercise…
              </option>
              <ExerciseOptions exclude={addedIds} />
            </select>
          </label>
        </section>
      </div>

      <div className="section-break">
        {armedDelete ? (
          <div className="routine-delete-confirm hazard-zone">
            <span className="routine-delete-actions">
              <button type="button" className="btn is-danger" onClick={handleDelete}>
                Delete routine
              </button>
              <button type="button" className="btn is-quiet" onClick={() => setArmedDelete(false)}>
                Cancel
              </button>
            </span>
            <p className="setting-hint is-warning">
              {plannedCount > 0
                ? `It's planned on ${plannedCount} ${plannedCount === 1 ? 'day' : 'days'}, which will be cleared. Workouts you've already logged keep their sets.`
                : "This can't be undone."}
            </p>
          </div>
        ) : (
          <button type="button" className="btn is-danger-quiet routine-delete-trigger" onClick={() => setArmedDelete(true)}>
            Delete routine
          </button>
        )}
      </div>
    </main>
  )
}

export default RoutineEditor
