import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import ExerciseImage from '../components/ExerciseImage'
import ExerciseOptions from '../components/ExerciseOptions'
import SessionSets from '../components/SessionSets'
import { EXERCISE_CATALOG } from '../data/exercises'
import { isValidISODate } from '../lib/date'
import { isBodyweightExercise } from '../lib/exerciseCatalog'
import { formatWorkoutDate } from '../lib/formatDate'
import { groupSetsByExercise } from '../lib/groupSets'
import { parseSetInput, type SetValues } from '../lib/setInput'
import { todayISO } from '../lib/workoutDay'
import { useHistoryStore } from '../store/historyStore'
import './WorkoutDetail.css'

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}

function EmptyStateIcon() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  )
}

function WorkoutDetail() {
  const { date } = useParams<{ date: string }>()
  // The parameter is whatever is in the address bar, and a day page is a place you can *write*
  // to — so both halves are checked here rather than trusted. Planning owns the future; this
  // page only ever records something that has already happened.
  const isLoggable = !!date && isValidISODate(date) && date <= todayISO()

  const { dayDate, daySets, dayLoaded, loadDay, addDaySet, updateDaySet, removeDaySet } = useHistoryStore(
    useShallow((state) => ({
      dayDate: state.dayDate,
      daySets: state.daySets,
      dayLoaded: state.dayLoaded,
      loadDay: state.loadDay,
      addDaySet: state.addDaySet,
      updateDaySet: state.updateDaySet,
      removeDaySet: state.removeDaySet,
    })),
  )

  /*
   * The store outlives this page, so on arrival it still holds the day that was open last. The
   * effect below clears it, but not before the first paint — without this the previous day's
   * sets flash under the new day's title, which on a record you are about to edit is the worst
   * possible thing to render.
   */
  const isCurrentDay = dayDate === date
  const loaded = isCurrentDay && dayLoaded
  const sets = useMemo(() => (isCurrentDay ? daySets : []), [isCurrentDay, daySets])
  const exerciseGroups = useMemo(() => groupSetsByExercise(sets), [sets])

  const [exerciseTypeId, setExerciseTypeId] = useState(EXERCISE_CATALOG[0].id)
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [flashedSetId, setFlashedSetId] = useState<string | null>(null)
  const isBodyweight = isBodyweightExercise(exerciseTypeId)
  const weightInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isLoggable && date) loadDay(date)
  }, [date, isLoggable, loadDay])

  // Matches `set-stamped` in SessionSets.css; change one and change the other.
  useEffect(() => {
    if (!flashedSetId) return
    const timeout = setTimeout(() => setFlashedSetId(null), 2600)
    return () => clearTimeout(timeout)
  }, [flashedSetId])

  /** The bodyweight boundary guard the Log page carries, for the same reason: `weight` means
   *  total load on one side of it and added load on the other. */
  function selectExercise(nextId: string) {
    if (isBodyweightExercise(nextId) !== isBodyweight) setWeight('')
    setExerciseTypeId(nextId)
  }

  function selectAndFocus(nextId: string) {
    selectExercise(nextId)
    // Inside a tap handler, so iOS treats it as a user gesture and opens the keyboard.
    weightInput.current?.focus()
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    const values = parseSetInput(weight, reps, isBodyweight)
    if (!values) return

    const id = await addDaySet(exerciseTypeId, values)
    if (id) setFlashedSetId(id)
    setWeight('')
    setReps('')
  }

  async function handleEditSet(id: string, values: SetValues) {
    await updateDaySet(id, values)
    setFlashedSetId(id)
  }

  if (!isLoggable) {
    return (
      <main className="page">
        <div className="page-head">
          <Link to="/history" className="back-link">
            <BackIcon />
            History
          </Link>
          <h1>Workout</h1>
        </div>

        <div className="placard">
          <div className="empty">
            <EmptyStateIcon />
            <p>
              {date && isValidISODate(date)
                ? "That day hasn't happened yet — a future day is something you plan, not something you log."
                : "That isn't a day this log can show."}
            </p>
            <Link to={date && isValidISODate(date) ? '/plan' : '/history'} className="btn">
              {date && isValidISODate(date) ? 'Plan a day' : 'Back to history'}
            </Link>
          </div>
        </div>
      </main>
    )
  }

  const isToday = date === todayISO()

  return (
    <main className="page">
      {/* The date titles the page rather than the card, so the card holds only the record. */}
      <div className="page-head">
        <Link to="/history" className="back-link">
          <BackIcon />
          History
        </Link>
        <h1>{formatWorkoutDate(date)}</h1>
      </div>

      <section className="placard">
        {/* The count waits for the read — "0 sets" on a day that has six is a worse first frame
            than no qualifier at all — and an empty day drops it entirely, since the empty state
            below says the same thing in a sentence that also tells you what to do about it. */}
        <h2>
          Session
          {loaded && sets.length > 0 && (
            <span className="title-qualifier">· {sets.length === 1 ? '1 set' : `${sets.length} sets`}</span>
          )}
        </h2>

        {exerciseGroups.length === 0 ? (
          <div className="empty">
            <EmptyStateIcon />
            {/* `loaded` separates the two: an unread day and an empty one want different
                sentences, and the read takes long enough on a cold start to be seen. */}
            <p>{loaded ? 'Nothing logged on this day yet — add the sets below.' : 'Reading this day…'}</p>
          </div>
        ) : (
          <SessionSets
            exerciseGroups={exerciseGroups}
            onRemoveSet={removeDaySet}
            onEditSet={handleEditSet}
            onSelectExercise={selectAndFocus}
            highlightId={flashedSetId}
          />
        )}
      </section>

      {/*
        Deliberately not the Log page's instrument. That form is read at arm's length in a dim
        room between sets; this one is filled in afterwards, from memory, sitting down — so it
        is an ordinary form and the two readouts stay the Log page's alone.
      */}
      <section className="placard day-log">
        <h2>
          Add a set <span className="title-qualifier">· {isToday ? 'today' : 'catching up'}</span>
        </h2>

        <form className="day-log-form" onSubmit={handleSubmit}>
          <label className="day-log-field">
            <span className="stencil day-log-label">Exercise</span>
            <span className="day-log-exercise">
              <ExerciseImage exerciseTypeId={exerciseTypeId} size="sm" />
              <select
                className="control exercise-select"
                value={exerciseTypeId}
                onChange={(event) => selectExercise(event.target.value)}
              >
                <ExerciseOptions />
              </select>
            </span>
          </label>

          <div className="day-log-row">
            <label className="day-log-field">
              <span className="stencil day-log-label">Weight (kg)</span>
              <input
                ref={weightInput}
                className="control day-log-input"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.5"
                placeholder="—"
                value={weight}
                onChange={(event) => setWeight(event.target.value)}
                required={!isBodyweight}
              />
            </label>

            <label className="day-log-field">
              <span className="stencil day-log-label">Reps</span>
              <input
                className="control day-log-input"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                placeholder="—"
                value={reps}
                onChange={(event) => setReps(event.target.value)}
                required
              />
            </label>
          </div>

          <button type="submit" className="btn is-primary day-log-submit">
            Add set
          </button>
        </form>
      </section>
    </main>
  )
}

export default WorkoutDetail
