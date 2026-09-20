import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import ExerciseImage from '../components/ExerciseImage'
import ExerciseOptions from '../components/ExerciseOptions'
import { ChevronDownIcon, ChevronLeftIcon, ChevronUpIcon, ListIcon, PlusIcon, XIcon } from '../components/icons'
import { equipmentLabel, exerciseName, isBodyweightExercise } from '../lib/exerciseCatalog'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { countLabel } from '../lib/plural'
import { WRITE_FAILED } from '../lib/storageError'
import { weightFieldLabel } from '../lib/setInput'
import { formatNumber, toDisplayWeight, toStoredWeight, weightStep } from '../lib/units'
import { usePlanStore, type RoutineTargetField } from '../store/planStore'
import { useSettingsStore } from '../store/settingsStore'
import type { RoutineExercise } from '../types/workout'
import './RoutineEditor.css'

interface TargetFieldProps {
  ariaLabel: string
  /** In the unit shown, already converted. Blank means this set prescribes no number here. */
  value: string
  step: number
  min: number
  onCommit: (raw: string) => void
}

/**
 * One number on one prescribed set. **Committed on blur and Enter, not on change** — a number
 * typed digit by digit would otherwise write "1", then "12", then "125" as three prescriptions.
 *
 * Blank is a first-class value: clearing the field removes that number while keeping the set.
 * The column heading names the field visually; `ariaLabel` carries it per row.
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
    writeFailed,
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
      writeFailed: state.writeFailed,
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

  /*
   * `null` until the routine is in hand — this is the page `useDocumentTitle`'s "not named yet"
   * state exists for. It reads `routine.name` and not `nameDraft`, so the title follows what is
   * stored rather than what is half-typed.
   */
  useDocumentTitle(routine ? routine.name : loaded ? 'Routine not found' : null)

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
      <main className="page" id="main">
        <div className="page-head">
          <Link to="/plan" className="back-link">
            <ChevronLeftIcon />
            Plan
          </Link>
          {/* Named like the branch that resolves, so this state is a page rather than a stray
              panel — the same reason the day route titles a date it cannot show. */}
          <h1>Routine not found</h1>
        </div>
        {/* On the rack so the frame keeps the width it had on the routine that did resolve. */}
        <div className="page-columns">
          <div className="placard">
            <div className="empty">
              <ListIcon />
              <p>This routine couldn&apos;t be found — it may have been deleted.</p>
            </div>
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
    <main className="page" id="main">
      <div className="page-head">
        <Link to="/plan" className="back-link">
          <ChevronLeftIcon />
          Plan
        </Link>
        {/*
          The routine's name, and the page's only heading — this was the one route in the app with
          no `h1` at all, so a reader arriving here was told nothing about where they had landed.
          It shows what is *stored*, while the field below edits it, which is why a rename appears
          here only once it commits on blur.
        */}
        <h1>{routine.name}</h1>
        {/* This editor has no Save button — every change writes through immediately — so a refused
            write is the one thing that can make the screen disagree with the database, and it has
            to say so rather than just not happening. */}
        {writeFailed && (
          <p className="setting-hint is-error" role="alert">
            {WRITE_FAILED}
          </p>
        )}
      </div>

      {/*
        One stack, and it fills track 1 rather than centring itself in the rack: an editor has
        nothing to put in a second track, and a placard bolted under the left end of a wide rack
        still shares the sign's edge where a centred one shares nothing.
      */}
      <div className="page-columns">
        <div className="page-column">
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
                  <ListIcon />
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
                            <ChevronUpIcon />
                          </button>
                          <button
                            type="button"
                            className="icon-button"
                            data-move={`${entry.exerciseTypeId}:1`}
                            disabled={index === routine.exercises.length - 1}
                            onClick={() => handleMove(index, 1)}
                            aria-label={`Move ${exerciseName(entry.exerciseTypeId)} down`}
                          >
                            <ChevronDownIcon />
                          </button>
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => removeRoutineExercise(routine.id, entry.exerciseTypeId)}
                            aria-label={`Remove ${exerciseName(entry.exerciseTypeId)}`}
                          >
                            <XIcon />
                          </button>
                        </span>

                        {/* Nothing until asked: an unprescribed exercise shows only the button. */}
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
                                    <XIcon />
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
                    ? `It's planned on ${countLabel(plannedCount, 'day')}, which will be cleared. Workouts you've already logged keep their sets.`
                    : "This can't be undone."}
                </p>
              </div>
            ) : (
              <button type="button" className="btn is-danger-quiet routine-delete-trigger" onClick={() => setArmedDelete(true)}>
                Delete routine
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}

export default RoutineEditor
