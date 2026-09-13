import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import RoutineRow from '../components/RoutineRow'
import { exerciseName } from '../lib/exerciseCatalog'
import { formatPlanDate } from '../lib/formatDate'
import { todayISO } from '../lib/workoutDay'
import { routineForDay, usePlanStore } from '../store/planStore'
import './Plan.css'

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  )
}

function ListIcon() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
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

/* A pencil, not the list's usual right-chevron: the row's own chevron already means "expand". */
function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4z" />
    </svg>
  )
}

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
      loadPlan: state.loadPlan,
      createRoutine: state.createRoutine,
      deleteRoutine: state.deleteRoutine,
      assignRoutine: state.assignRoutine,
      unassignDate: state.unassignDate,
    })),
  )

  const today = todayISO()
  const [newName, setNewName] = useState<string | null>(null)
  const [armedDelete, setArmedDelete] = useState<string | null>(null)
  const [assignRoutineId, setAssignRoutineId] = useState('')
  const [assignDate, setAssignDate] = useState(today)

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
    if (!name) return

    const id = await createRoutine(name)
    setNewName(null)
    navigate(`/plan/routines/${id}`)
  }

  async function handleAssign(event: React.FormEvent) {
    event.preventDefault()
    if (!selectedRoutineId || assignDate < today) return

    await assignRoutine(assignDate, selectedRoutineId)
  }

  async function handleDelete(id: string) {
    setArmedDelete(null)
    await deleteRoutine(id)
  }

  return (
    <main className="page">
      <div className="page-head">
        <h1>Plan</h1>
        <p>Days you've committed to, and the routines you build them from.</p>
      </div>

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
                    <RemoveIcon />
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        {routines.length > 0 && (
          <form className="assign-form placard-footer" onSubmit={handleAssign}>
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
                onChange={(event) => setAssignDate(event.target.value)}
                required
              />
            </label>

            <button type="submit" className="btn is-primary">
              Plan this day
            </button>
          </form>
        )}
      </section>

      {/* The library the schedule draws from — a step back from it, not a peer. */}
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
                    <EditIcon />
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
                          ? `It's planned on ${plannedCount} ${plannedCount === 1 ? 'day' : 'days'}, which will be cleared.`
                          : 'This routine will be gone for good.'}
                      </span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn is-danger-quiet routine-delete"
                      onClick={() => setArmedDelete(routine.id)}
                    >
                      <RemoveIcon />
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
            <form className="new-routine-form" onSubmit={handleCreate}>
              <input
                className="control"
                type="text"
                placeholder="Push A"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                autoFocus
                required
              />
              <span className="new-routine-actions">
                <button type="submit" className="btn is-primary">
                  Create
                </button>
                <button type="button" className="btn is-quiet" onClick={() => setNewName(null)}>
                  Cancel
                </button>
              </span>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}

export default Plan
