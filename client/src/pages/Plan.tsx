import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import RoutineRow from '../components/RoutineRow'
import { CalendarIcon, ListIcon, PencilIcon, XIcon } from '../components/icons'
import { formatPlanDate } from '../lib/formatDate'
import type { MessageKey } from '../lib/i18n'
import { READ_FAILED, WRITE_FAILED } from '../lib/storageError'
import { todayISO } from '../lib/workoutDay'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useExerciseName, useLocale, useT } from '../store/localeStore'
import { routineForDay, usePlanStore } from '../store/planStore'
import './Plan.css'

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

  const t = useT()
  const locale = useLocale()
  const exerciseName = useExerciseName()

  useDocumentTitle(t('route.plan'))

  const today = todayISO()

  function exerciseSummary(exerciseTypeIds: string[]): string {
    if (exerciseTypeIds.length === 0) return t('plan.noExercisesYet')
    return exerciseTypeIds.map(exerciseName).join(' · ')
  }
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
  const [assignError, setAssignError] = useState<MessageKey | null>(null)
  const [nameError, setNameError] = useState<MessageKey | null>(null)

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
      setNameError('plan.nameRequired')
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
      setAssignError('plan.pickRoutine')
      return
    }
    if (!assignDate) {
      setAssignError('plan.pickDay')
      return
    }
    // Planning owns the future; the day route owns the past. Named rather than silently refused,
    // which is what this did before.
    if (assignDate < today) {
      setAssignError('plan.dayHasPassed')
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
        <h1>{t('plan.title')}</h1>
        <p>{t('plan.intro')}</p>
        {/* Scheduling, creating and deleting all write; one message for all of them, because the
            problem is the same on every path — see `planStore.writeFailed`. */}
        {writeFailed && (
          <p className="setting-hint is-error" role="alert">
            {t(WRITE_FAILED)}
          </p>
        )}
      </div>

      <div className="page-columns">
        <div className="page-column">
          <section className="placard">
            <h2>{t('plan.scheduled')}</h2>

            {plannedDays.length === 0 ? (
              <div className="empty">
                <CalendarIcon />
                {/* Waits for the read, as the Routines list below already did. Claiming an empty
                    schedule before the store has answered is the same defect the Log page had. */}
                <p>
                  {!loaded
                    ? t('plan.reading')
                    : loadFailed
                      ? t(READ_FAILED)
                      : routines.length === 0
                        ? t('plan.emptyNoRoutines')
                        : t('plan.empty')}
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
                          {formatPlanDate(day.date, locale)}
                          {day.date === today && <span className="planned-day-today">{t('plan.today')}</span>}
                        </span>
                        <span className="planned-day-routine">{routine?.name ?? t('plan.unknownRoutine')}</span>
                        <span className="planned-day-exercises">
                          {exerciseSummary(routine?.exercises.map((entry) => entry.exerciseTypeId) ?? [])}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => unassignDate(day.date)}
                        aria-label={t('plan.removePlanFor', { date: formatPlanDate(day.date, locale) })}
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
                  {t('plan.routine')}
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
                  {t('plan.day')}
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
                    {t(assignError)}
                  </p>
                )}

                <button type="submit" className="btn is-primary">
                  {t('plan.planThisDay')}
                </button>
              </form>
            )}
          </section>
        </div>

        {/* The library the schedule draws from — a step back from it, not a peer. */}
        <div className="page-column">
          <section className="placard section-break">
            <h2>{t('plan.routines')}</h2>

            {loaded && routines.length === 0 && (
              <div className="empty">
                <ListIcon />
                <p>{t('plan.noRoutines')}</p>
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
                        aria-label={t('plan.editRoutine', { name: routine.name })}
                      >
                        {/* A pencil, not the list's usual right-chevron: the row's own chevron already means "expand". */}
                        <PencilIcon />
                      </Link>
                    }
                    footer={
                      armedDelete === routine.id ? (
                        <span className="routine-confirm hazard-zone">
                          <button type="button" className="btn is-danger" onClick={() => handleDelete(routine.id)}>
                            {t('plan.delete')}
                          </button>
                          <button type="button" className="btn is-quiet" onClick={() => setArmedDelete(null)}>
                            {t('plan.cancel')}
                          </button>
                          <span className="setting-hint is-warning">
                            {plannedCount > 0
                              ? t('plan.deleteWarningPlanned', { count: plannedCount })
                              : t('plan.deleteWarning')}
                          </span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn is-danger-quiet routine-delete"
                          onClick={() => setArmedDelete(routine.id)}
                        >
                          <XIcon />
                          {t('plan.deleteRoutine')}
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
                  {t('plan.newRoutine')}
                </button>
              ) : (
                <form className="new-routine-form" noValidate onSubmit={handleCreate}>
                  <input
                    className="control"
                    type="text"
                    placeholder={t('plan.newRoutinePlaceholder')}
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
                      {t('plan.create')}
                    </button>
                    <button
                      type="button"
                      className="btn is-quiet"
                      onClick={() => {
                        setNewName(null)
                        setNameError(null)
                      }}
                    >
                      {t('plan.cancel')}
                    </button>
                  </span>
                  {nameError && (
                    <p className="field-error" role="alert" id="new-routine-error">
                      {t(nameError)}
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
