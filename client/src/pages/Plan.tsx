import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import RoutineRow from '../components/RoutineRow'
import { CalendarIcon, ListIcon, PencilIcon, XIcon } from '../components/icons'
import { exerciseName } from '../lib/exerciseCatalog'
import { formatPlanDate } from '../lib/formatDate'
import { countLabel } from '../lib/plural'
import { READ_FAILED, WRITE_FAILED } from '../lib/storageError'
import { todayISO } from '../lib/workoutDay'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { routineForDay, usePlanStore } from '../store/planStore'
import './Plan.css'

function exerciseSummary(exerciseTypeIds: string[]): string {
  if (exerciseTypeIds.length === 0) return 'No exercises yet'
  return exerciseTypeIds.map(exerciseName).join(' · ')
}

function Plan() {
  const navigate = useNavigate()
  const {
    routines,
    plannedDays,
    loaded,
    loadFailed,
    writeFailed,
    loadPlan,
    createRoutine,
    deleteRoutine,
    assignRoutine,
    unassignDate,
  } = usePlanStore(
    useShallow((state) => ({
      routines: state.routines,
      plannedDays: state.plannedDays,
      loaded: state.loaded,
      loadFailed: state.loadFailed,
      writeFailed: state.writeFailed,
      loadPlan: state.loadPlan,
      createRoutine: state.createRoutine,
      deleteRoutine: state.deleteRoutine,
      assignRoutine: state.assignRoutine,
      unassignDate: state.unassignDate,
    })),
  )

  useDocumentTitle('Plan')

  const today = todayISO()
  const [newName, setNewName] = useState<string | null>(null)
  const [armedDelete, setArmedDelete] = useState<string | null>(null)
  const [assignRoutineId, setAssignRoutineId] = useState('')
  const [assignDate, setAssignDate] = useState(today)
  /*
   * The product validates, not the platform — the same rule `SessionSets` states and the two log
   * forms follow. These two forms were the exception: `required` and `min` raised the browser's
   * own validation bubble, in the system font, in an app that themes the caret and the scrollbar
   * so nothing arrives from no world at all. `min` stays on the input, because there it is the
   * date picker's affordance rather than the check.
   */
  const [assignError, setAssignError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)

  useEffect(() => {
    loadPlan()
  }, [loadPlan])

  // Must name a routine that still exists, or the select shows the first one while holding a stale id.
  const selectedRoutineId = routines.some((routine) => routine.id === assignRoutineId)
    ? assignRoutineId
    : (routines[0]?.id ?? '')

  const plannedCountByRoutine = useMemo(() => {
    const counts = new Map<string, number>()
    for (const day of plannedDays) counts.set(day.routineId, (counts.get(day.routineId) ?? 0) + 1)
    return counts
  }, [plannedDays])

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault()
    const name = (newName ?? '').trim()
    if (!name) {
      setNameError('Give the routine a name — "Push A", "Legs", whatever you call it.')
      return
    }
    setNameError(null)

    const id = await createRoutine(name)
    // Refused: `writeFailed` says so below, and the half-typed name stays in the field.
    if (!id) return

    setNewName(null)
    navigate(`/plan/routines/${id}`)
  }

  async function handleAssign(event: React.FormEvent) {
    event.preventDefault()
    if (!selectedRoutineId) {
      setAssignError('Pick a routine to plan.')
      return
    }
    if (!assignDate) {
      setAssignError('Pick a day to plan it on.')
      return
    }
    // Planning owns the future; the day route owns the past. Named rather than silently refused,
    // which is what this did before.
    if (assignDate < today) {
      setAssignError("That day has already been — you can log it from History, but not plan it.")
      return
    }

    setAssignError(null)
    await assignRoutine(assignDate, selectedRoutineId)
  }

  async function handleDelete(id: string) {
    setArmedDelete(null)
    await deleteRoutine(id)
  }

  return (
    <main className="page" id="main">
      <div className="page-head">
        <h1>Plan</h1>
        <p>Days you've committed to, and the routines you build them from.</p>
        {/* Scheduling, creating and deleting all write; one message for all of them, because the
            problem is the same on every path — see `planStore.writeFailed`. */}
        {writeFailed && (
          <p className="setting-hint is-error" role="alert">
            {WRITE_FAILED}
          </p>
        )}
      </div>

      <div className="page-columns">
        <div className="page-column">
          <section className="placard">
            <h2>Scheduled</h2>

            {plannedDays.length === 0 ? (
              <div className="empty">
                <CalendarIcon />
                {/* Waits for the read, as the Routines list below already did. Claiming an empty
                    schedule before the store has answered is the same defect the Log page had. */}
                <p>
                  {!loaded
                    ? 'Reading your schedule…'
                    : loadFailed
                      ? READ_FAILED
                      : routines.length === 0
                        ? 'Nothing planned yet — build a routine below, then pick a day for it.'
                        : 'Nothing planned yet — pick a routine and a day below.'}
                </p>
              </div>
            ) : (
              <ul className="planned-days">
                {plannedDays.map((day) => {
                  const routine = routineForDay(routines, day)
                  return (
                    <li key={day.date}>
                      <div className="planned-day-text">
                        <span className="planned-day-date">
                          {formatPlanDate(day.date)}
                          {day.date === today && <span className="planned-day-today">Today</span>}
                        </span>
                        <span className="planned-day-routine">{routine?.name ?? 'Unknown routine'}</span>
                        <span className="planned-day-exercises">
                          {exerciseSummary(routine?.exercises.map((entry) => entry.exerciseTypeId) ?? [])}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => unassignDate(day.date)}
                        aria-label={`Remove the plan for ${formatPlanDate(day.date)}`}
                      >
                        <XIcon />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}

            {routines.length > 0 && (
              <form className="assign-form placard-footer" noValidate onSubmit={handleAssign}>
                <label>
                  Routine
                  <select
                    className="control exercise-select"
                    value={selectedRoutineId}
                    onChange={(event) => setAssignRoutineId(event.target.value)}
                  >
                    {routines.map((routine) => (
                      <option key={routine.id} value={routine.id}>
                        {routine.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Day
                  <input
                    className="control"
                    type="date"
                    min={today}
                    value={assignDate}
                    onChange={(event) => {
                      setAssignDate(event.target.value)
                      setAssignError(null)
                    }}
                    aria-invalid={assignError !== null || undefined}
                    aria-describedby={assignError ? 'assign-error' : undefined}
                  />
                </label>

                {assignError && (
                  <p className="field-error" role="alert" id="assign-error">
                    {assignError}
                  </p>
                )}

                <button type="submit" className="btn is-primary">
                  Plan this day
                </button>
              </form>
            )}
          </section>
        </div>

        {/* The library the schedule draws from — a step back from it, not a peer. */}
        <div className="page-column">
          <section className="placard section-break">
            <h2>Routines</h2>

            {loaded && routines.length === 0 && (
              <div className="empty">
                <ListIcon />
                <p>No routines left — build one and you can drop it onto any day.</p>
              </div>
            )}

            <ul className="routine-list">
              {routines.map((routine) => {
                const exerciseTypeIds = routine.exercises.map((entry) => entry.exerciseTypeId)
                const plannedCount = plannedCountByRoutine.get(routine.id) ?? 0
                return (
                  <RoutineRow
                    key={routine.id}
                    name={routine.name}
                    meta={exerciseSummary(exerciseTypeIds)}
                    exerciseTypeIds={exerciseTypeIds}
                    action={
                      <Link
                        to={`/plan/routines/${routine.id}`}
                        className="icon-button"
                        aria-label={`Edit ${routine.name}`}
                      >
                        {/* A pencil, not the list's usual right-chevron: the row's own chevron already means "expand". */}
                        <PencilIcon />
                      </Link>
                    }
                    footer={
                      armedDelete === routine.id ? (
                        <span className="routine-confirm hazard-zone">
                          <button type="button" className="btn is-danger" onClick={() => handleDelete(routine.id)}>
                            Delete
                          </button>
                          <button type="button" className="btn is-quiet" onClick={() => setArmedDelete(null)}>
                            Cancel
                          </button>
                          <span className="setting-hint is-warning">
                            {plannedCount > 0
                              ? `It's planned on ${countLabel(plannedCount, 'day')}, which will be cleared.`
                              : 'This routine will be gone for good.'}
                          </span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn is-danger-quiet routine-delete"
                          onClick={() => setArmedDelete(routine.id)}
                        >
                          <XIcon />
                          Delete routine
                        </button>
                      )
                    }
                  />
                )
              })}
            </ul>

            <div className="placard-footer">
              {newName === null ? (
                <button type="button" className="btn plan-add" onClick={() => setNewName('')}>
                  + New routine
                </button>
              ) : (
                <form className="new-routine-form" noValidate onSubmit={handleCreate}>
                  <input
                    className="control"
                    type="text"
                    placeholder="Push A"
                    value={newName}
                    onChange={(event) => {
                      setNewName(event.target.value)
                      setNameError(null)
                    }}
                    autoFocus
                    aria-invalid={nameError !== null || undefined}
                    aria-describedby={nameError ? 'new-routine-error' : undefined}
                  />
                  <span className="new-routine-actions">
                    <button type="submit" className="btn is-primary">
                      Create
                    </button>
                    <button
                      type="button"
                      className="btn is-quiet"
                      onClick={() => {
                        setNewName(null)
                        setNameError(null)
                      }}
                    >
                      Cancel
                    </button>
                  </span>
                  {nameError && (
                    <p className="field-error" role="alert" id="new-routine-error">
                      {nameError}
                    </p>
                  )}
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}

export default Plan
