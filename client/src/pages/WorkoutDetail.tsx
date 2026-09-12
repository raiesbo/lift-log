import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import ExerciseImage from '../components/ExerciseImage'
import ExerciseOptions from '../components/ExerciseOptions'
import LiveAnnouncer from '../components/LiveAnnouncer'
import SessionSets from '../components/SessionSets'
import { EXERCISE_CATALOG } from '../data/exercises'
import { isValidISODate } from '../lib/date'
import { exerciseName, isBodyweightExercise } from '../lib/exerciseCatalog'
import { formatWorkoutDate } from '../lib/formatDate'
import { groupSetsByExercise } from '../lib/groupSets'
import { formatLoad } from '../lib/load'
import { validateSetInput, type SetInputError, type SetValues } from '../lib/setInput'
import { weightStep } from '../lib/units'
import { useSettingsStore } from '../store/settingsStore'
import { todayISO } from '../lib/workoutDay'
import { useHistoryStore } from '../store/historyStore'
import './WorkoutDetail.css'

// Read once at module load, like TrendCharts does: this scroll is JS and knows nothing about
// the CSS media query the rest of the app's motion honours.
const REDUCED_MOTION =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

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
  const unit = useSettingsStore((state) => state.unit)

  const [exerciseTypeId, setExerciseTypeId] = useState(EXERCISE_CATALOG[0].id)
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [flashedSetId, setFlashedSetId] = useState<string | null>(null)
  const [formError, setFormError] = useState<SetInputError | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const isBodyweight = isBodyweightExercise(exerciseTypeId)
  const weightInput = useRef<HTMLInputElement>(null)
  const sessionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (isLoggable && date) loadDay(date)
  }, [date, isLoggable, loadDay])

  // Matches `set-stamped` in SessionSets.css; change one and change the other.
  useEffect(() => {
    if (!flashedSetId) return
    const timeout = setTimeout(() => setFlashedSetId(null), 2600)
    return () => clearTimeout(timeout)
  }, [flashedSetId])

  /*
   * Bring the stamped row into view. A new set lands inside its exercise group rather than at
   * the bottom of the list, so on a long session the confirmation can be well off screen — and
   * an unseen confirmation is the same as none. `block: 'nearest'` means this does nothing at
   * all when the row is already visible, which is the common case.
   */
  useEffect(() => {
    if (!flashedSetId) return
    const row = sessionRef.current?.querySelector(`[data-set-id="${flashedSetId}"]`)
    row?.scrollIntoView({ block: 'nearest', behavior: REDUCED_MOTION ? 'auto' : 'smooth' })
  }, [flashedSetId])

  /** The bodyweight boundary guard the Log page carries, for the same reason: `weight` means
   *  total load on one side of it and added load on the other. */
  function selectExercise(nextId: string) {
    if (isBodyweightExercise(nextId) !== isBodyweight) setWeight('')
    setExerciseTypeId(nextId)
    setFormError(null)
  }

  function selectAndFocus(nextId: string) {
    selectExercise(nextId)
    // Inside a tap handler, so iOS treats it as a user gesture and opens the keyboard.
    weightInput.current?.focus()
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    const result = validateSetInput(weight, reps, isBodyweight, unit)
    if (result.error) {
      setFormError(result.error)
      return
    }

    setFormError(null)
    const id = await addDaySet(exerciseTypeId, result.values)
    if (id) setFlashedSetId(id)
    setAnnouncement(
      `Logged ${exerciseName(exerciseTypeId)}, ${formatLoad(exerciseTypeId, result.values.weight, unit)} by ${result.values.reps} reps.`,
    )
    setWeight('')
    setReps('')
  }

  async function handleEditSet(id: string, values: SetValues, setExerciseTypeId: string) {
    await updateDaySet(id, values)
    setFlashedSetId(id)
    setAnnouncement(`Set updated to ${formatLoad(setExerciseTypeId, values.weight, unit)} by ${values.reps} reps.`)
  }

  async function handleRemoveSet(id: string) {
    await removeDaySet(id)
    setAnnouncement('Set removed.')
  }

  if (!isLoggable) {
    // A real date in the future, versus a string that is not a date at all. Both title the page
    // with what was asked for rather than a generic "Workout": a mis-tap you cannot read back
    // is a mis-tap you cannot diagnose.
    const isFutureDate = !!date && isValidISODate(date)

    return (
      <main className="page">
        <div className="page-head">
          <Link to="/history" className="back-link">
            <BackIcon />
            History
          </Link>
          <h1>{isFutureDate ? formatWorkoutDate(date) : 'Not a day'}</h1>
        </div>

        <div className="placard">
          <div className="empty">
            <EmptyStateIcon />
            <p>
              {isFutureDate
                ? "That day hasn't happened yet — a future day is something you plan, not something you log."
                : `“${date ?? ''}” isn't a date this log can show. Dates look like 2026-09-11.`}
            </p>
            <Link to={isFutureDate ? '/plan' : '/history'} className="btn">
              {isFutureDate ? 'Plan a day' : 'Back to history'}
            </Link>
          </div>
        </div>
      </main>
    )
  }

  const isToday = date === todayISO()

  return (
    <main className="page">
      <LiveAnnouncer message={announcement} />

      {/* The date titles the page rather than the card, so the card holds only the record. */}
      <div className="page-head">
        <Link to="/history" className="back-link">
          <BackIcon />
          History
        </Link>
        <h1>{formatWorkoutDate(date)}</h1>
      </div>

      {/*
        The form leads and the record follows, exactly as the Log page reads. It used to sit
        below the session, which meant the list grew *away* from the submit button: on a long
        day the stamp — this design system's entire confirmation vocabulary — landed hundreds of
        pixels off screen, and every backfilled set was confirmed by nothing. It also put an
        empty placard between you and the form on precisely the day you came here to fill in.

        Deliberately not the Log page's instrument, though. That form is read at arm's length in
        a dim room between sets; this one is filled in afterwards, from memory, sitting down —
        so it is an ordinary form and the two readouts stay the Log page's alone.
      */}
      <section className="placard day-log">
        <h2>
          Add a set <span className="title-qualifier">· {isToday ? 'today' : 'catching up'}</span>
        </h2>

        <form className="day-log-form" noValidate onSubmit={handleSubmit}>
          <div className="day-log-field">
            <div className="day-log-field-head">
              <label className="stencil field-label" htmlFor="day-log-exercise">
                Exercise
              </label>
              {/* The Log page pairs its picker with this; without it the day page's only route
                  into 83 entries is the native select. */}
              <Link className="log-browse" to={`/exercises?exercise=${encodeURIComponent(exerciseTypeId)}`}>
                Browse all
                <ChevronIcon />
              </Link>
            </div>
            <span className="day-log-exercise">
              <ExerciseImage exerciseTypeId={exerciseTypeId} size="sm" />
              <select
                id="day-log-exercise"
                className="control exercise-select"
                value={exerciseTypeId}
                onChange={(event) => selectExercise(event.target.value)}
              >
                <ExerciseOptions />
              </select>
            </span>
          </div>

          <div className="day-log-row">
            <label className="day-log-field">
              <span className="stencil field-label">{isBodyweight ? `Added (${unit})` : `Weight (${unit})`}</span>
              <input
                ref={weightInput}
                className="control day-log-input"
                type="number"
                inputMode="decimal"
                min="0"
                step={weightStep(unit)}
                placeholder="—"
                value={weight}
                onChange={(event) => {
                  setWeight(event.target.value)
                  setFormError(null)
                }}
                aria-invalid={formError?.field === 'weight' || undefined}
              />
            </label>

            <label className="day-log-field">
              <span className="stencil field-label">Reps</span>
              <input
                className="control day-log-input"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                placeholder="—"
                value={reps}
                onChange={(event) => {
                  setReps(event.target.value)
                  setFormError(null)
                }}
                aria-invalid={formError?.field === 'reps' || undefined}
              />
            </label>
          </div>

          {formError && (
            <p className="day-log-error" role="alert">
              {formError.message}
            </p>
          )}

          <button type="submit" className="btn is-primary day-log-submit">
            Add set
          </button>
        </form>
      </section>
      <section className="placard" ref={sessionRef}>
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
            <p>{loaded ? 'Nothing logged on this day yet — add the first set above.' : 'Reading this day…'}</p>
          </div>
        ) : (
          <SessionSets
            exerciseGroups={exerciseGroups}
            onRemoveSet={handleRemoveSet}
            onEditSet={handleEditSet}
            onSelectExercise={selectAndFocus}
            highlightId={flashedSetId}
          />
        )}
      </section>

    </main>
  )
}

export default WorkoutDetail
