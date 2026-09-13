import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import ExerciseImage from '../components/ExerciseImage'
import ExerciseOptions from '../components/ExerciseOptions'
import LiveAnnouncer from '../components/LiveAnnouncer'
import SessionSets from '../components/SessionSets'
import TodayPlan from '../components/TodayPlan'
import { EXERCISE_CATALOG } from '../data/exercises'
import { exerciseName, getExercise, isBodyweightExercise } from '../lib/exerciseCatalog'
import { groupSetsByExercise } from '../lib/groupSets'
import { formatLoad } from '../lib/load'
import { planProgress } from '../lib/planProgress'
import { validateSetInput, weightFieldTerm, weightInputValue, type SetInputError, type SetValues } from '../lib/setInput'
import { weightStep } from '../lib/units'
import { useSettingsStore } from '../store/settingsStore'
import { todayISO } from '../lib/workoutDay'
import { usePlanStore } from '../store/planStore'
import { useWorkoutStore } from '../store/workoutStore'
import { useSetStamp } from '../hooks/useSetStamp'
import { useAnnouncement } from '../hooks/useAnnouncement'
import './Home.css'

function formatSessionDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

function EmptyStateIcon() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 6.5l11 11M4 9l3-3 2 2-3 3-2-2zM15 20l3-3-2-2-3 3 2 2zM17.5 6.5l-1.6 1.6M6.5 17.5l1.6-1.6" />
    </svg>
  )
}

function Home() {
  const {
    todaySets,
    todayLoaded,
    todayRoutine,
    lastSessionSets,
    lastSessionDate,
    loadToday,
    addSet,
    updateSet,
    removeSet,
    loadLastSession,
  } = useWorkoutStore()
  const unit = useSettingsStore((state) => state.unit)
  const routines = usePlanStore((state) => state.routines)
  const planLoaded = usePlanStore((state) => state.loaded)
  const loadPlan = usePlanStore((state) => state.loadPlan)
  // Planning today goes through `planStore` so the Plan page's schedule stays in step; it calls
  // `loadToday()` back into `workoutStore` for us.
  const assignRoutine = usePlanStore((state) => state.assignRoutine)
  const unassignDate = usePlanStore((state) => state.unassignDate)
  const exerciseGroups = useMemo(() => groupSetsByExercise(todaySets), [todaySets])
  const planEntries = todayRoutine?.exercises
  const planState = useMemo(() => planProgress(planEntries ?? [], todaySets), [planEntries, todaySets])

  const [searchParams, setSearchParams] = useSearchParams()
  const requestedExerciseId = searchParams.get('exercise')

  /*
   * `?exercise` is a one-shot instruction from the library, and this page mounts fresh on the
   * navigation that carries it — so it seeds the initial selection rather than being applied by an
   * effect afterwards. An id the catalog doesn't know is dropped, not selected: `lib/backup.ts`
   * doesn't validate ids, so unknown ones are reachable.
   */
  const [exerciseTypeId, setExerciseTypeId] = useState(
    () => (requestedExerciseId && getExercise(requestedExerciseId) ? requestedExerciseId : EXERCISE_CATALOG[0].id),
  )
  /*
   * Which groups the session list may fold. Only an exercise whose routine prescribed a set
   * count it has now met: `planProgress.done` is also true for a prescription-less entry after a
   * single set — most routines are prescription-less — so folding on `done` alone would close a
   * group the moment it opened. The exercise loaded in the form is never folded either; you are
   * still working on it, and a bonus set past the prescription must not land in a closed group.
   */
  const completedExerciseIds = useMemo(
    () =>
      planState
        .filter((entry) => entry.done && entry.targetSets !== null && entry.exerciseTypeId !== exerciseTypeId)
        .map((entry) => entry.exerciseTypeId),
    [planState, exerciseTypeId],
  )
  const { sessionRef, flashedSetId, stamp } = useSetStamp()
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [formError, setFormError] = useState<SetInputError | null>(null)
  const { message: announcement, announce } = useAnnouncement()
  const isBodyweight = isBodyweightExercise(exerciseTypeId)
  const weightInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadToday()
  }, [loadToday])

  useEffect(() => {
    loadPlan()
  }, [loadPlan])

  useEffect(() => {
    loadLastSession(exerciseTypeId)
  }, [exerciseTypeId, loadLastSession])

  /*
   * Having seeded the selection, drop the key — left in the URL it would start disagreeing with the
   * picker the moment the next selection is made. Only that key: a co-present `?settings` is the
   * drawer's, and wiping the whole query would close it. The focus is the other half of the arrival
   * and mirrors `selectFromPlan`, but a cross-route mount is not a user gesture, so iOS focuses the
   * field without raising the keyboard.
   */
  useEffect(() => {
    if (!requestedExerciseId) return
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('exercise')
        return next
      },
      { replace: true },
    )
    if (getExercise(requestedExerciseId)) weightInput.current?.focus()
  }, [requestedExerciseId, setSearchParams])

  /**
   * The only way to change the selected exercise. `weight` means total load on one side of the
   * bodyweight boundary and added load on the other, so an unsubmitted value must not cross it —
   * every caller goes through here rather than `setExerciseTypeId`.
   */
  function selectExercise(nextId: string) {
    if (isBodyweightExercise(nextId) !== isBodyweight) setWeight('')
    setExerciseTypeId(nextId)
    setFormError(null)
  }

  /** The log's own group marks: reload an exercise you are already alternating with. */
  function selectAndFocus(nextId: string) {
    selectExercise(nextId)
    // Inside a tap handler, so iOS treats it as a user gesture and opens the keyboard.
    weightInput.current?.focus()
  }

  /**
   * The plan's rows, which can carry targets. Prefilling is the point of a target: on a
   * prescribed exercise the two numbers arrive already filled and the set becomes one tap on ADD
   * SET instead of two trips to the number pad, which is the most expensive interaction in the
   * ten seconds this page exists for.
   *
   * It fills from the **next unlogged set**, not from a single figure for the whole exercise —
   * so a 12/10/8 pyramid hands you 12, then 10 once the first is in, then 8. `nextTarget` holds
   * the last prescribed set past the end, so a bonus set beyond the plan still arrives loaded.
   *
   * Only numbers the routine actually prescribes are written; an absent one leaves whatever was
   * in the box, exactly as picking an exercise any other way does.
   */
  function selectFromPlan(nextId: string) {
    selectExercise(nextId)

    const target = planState.find((entry) => entry.exerciseTypeId === nextId)?.nextTarget
    if (target?.weight !== undefined) {
      setWeight(weightInputValue(target.weight, isBodyweightExercise(nextId), unit))
    }
    if (target?.reps !== undefined) setReps(String(target.reps))

    weightInput.current?.focus()
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!exerciseTypeId) return

    const result = validateSetInput(weight, reps, isBodyweight, unit)
    if (result.error) {
      setFormError(result.error)
      return
    }

    setFormError(null)
    stamp(await addSet(exerciseTypeId, result.values))
    // The ordinal is what a lifter actually tracks mid-exercise, and it is the half of this
    // sentence that changes between otherwise identical sets.
    const setNumber = todaySets.filter((entry) => entry.exerciseTypeId === exerciseTypeId).length + 1
    announce(
      `Logged ${exerciseName(exerciseTypeId)} set ${setNumber}, ${formatLoad(exerciseTypeId, result.values.weight, unit)} by ${result.values.reps} reps.`,
    )
    setWeight('')
    setReps('')
  }

  /** A correction stamps the row it landed on, the same way logging a new set stamps its own. */
  async function handleEditSet(id: string, values: SetValues, setExerciseTypeId: string) {
    await updateSet(id, values)
    stamp(id)
    announce(`Set updated to ${formatLoad(setExerciseTypeId, values.weight, unit)} by ${values.reps} reps.`)
  }

  async function handleRemoveSet(id: string) {
    await removeSet(id)
    announce('Set removed.')
  }

  return (
    <main className="page">
      <LiveAnnouncer message={announcement} />

      {/*
        The head strip was the rack label, naming the exercise you were about to load — but the
        select names it and the drawing shows it, both within the same viewport, so the strip was
        the third statement of one fact. It carries the page's identity instead, which this page
        had nowhere else: it is the only route with no `.page-head` wall sign.
      */}
      <section className="placard">
        <h1>Log a set</h1>

        <form className="log-form" noValidate onSubmit={handleSubmit}>
          <div className="log-subject">
            <div className="log-field-head">
              <label className="stencil field-label" htmlFor="log-exercise">
                Exercise
              </label>
              {/* The dropdown is the fast path for a movement you can name; the library is the one
                  for a movement you have to recognise. */}
              <Link className="log-browse" to={`/exercises?exercise=${encodeURIComponent(exerciseTypeId)}`}>
                Browse all
                <ChevronIcon />
              </Link>
            </div>

            <div className="exercise-field">
              <ExerciseImage exerciseTypeId={exerciseTypeId} size="md" />
              <select
                id="log-exercise"
                className="control exercise-select"
                value={exerciseTypeId}
                onChange={(event) => selectExercise(event.target.value)}
              >
                <ExerciseOptions />
              </select>
            </div>

            {lastSessionSets.length > 0 && lastSessionDate && (
              <div className="last-session">
                <span className="last-session-label">Last time ({formatSessionDate(lastSessionDate)})</span>
                <ul className="last-session-sets">
                  {lastSessionSets.map((workoutSet) => (
                    <li key={workoutSet.id}>
                      {formatLoad(workoutSet.exerciseTypeId, workoutSet.weight, unit)} × {workoutSet.reps}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* The two readouts are the instrument: sized to be read at arm's length, in a dim
              room, by someone who is not looking carefully. */}
          <div className="log-entry">
            <div className="log-form-row">
              <label className="log-field">
                <span className="stencil field-label">{weightFieldTerm(isBodyweight)}</span>
                <input
                  ref={weightInput}
                  className="readout log-field-input"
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
                <span className="log-field-unit">{unit}</span>
              </label>

              <label className="log-field">
                <span className="stencil field-label">Reps</span>
                <input
                  className="readout log-field-input"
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
              <p className="log-error" role="alert">
                {formError.message}
              </p>
            )}

            <button type="submit" className="btn is-primary log-submit">
              Add set
            </button>
          </div>
        </form>
      </section>

      {/* The log sits directly under the form: what you just recorded, where you just recorded
          it. The plan is a between-exercise consultation, not a between-set one, so it takes
          the wider interval and the lower position. */}
      <section className="placard" ref={sessionRef}>
        {/* One qualifier, and it is the one that changes. The date it replaced restated the
            title — "Today's workout" already names the day — while the tally is the only count
            of the session on the live page. It waits for the read: "0 sets" on a day that has
            six is a worse first frame than no qualifier at all. */}
        <h2>
          Today&apos;s workout
          {todayLoaded && todaySets.length > 0 && (
            <span className="title-qualifier">· {todaySets.length === 1 ? '1 set' : `${todaySets.length} sets`}</span>
          )}
        </h2>

        {exerciseGroups.length === 0 ? (
          <div className="empty">
            <EmptyStateIcon />
            {/* `todayLoaded` separates the two: a session still being read and one that is
                genuinely empty want different sentences, and this page is resumed far more often
                than it is opened fresh. */}
            <p>
              {todayLoaded
                ? 'Nothing logged yet — pick an exercise above and add your first set.'
                : 'Reading today…'}
            </p>
          </div>
        ) : (
          <SessionSets
            exerciseGroups={exerciseGroups}
            onRemoveSet={handleRemoveSet}
            onEditSet={handleEditSet}
            onSelectExercise={selectAndFocus}
            highlightId={flashedSetId}
            completedExerciseIds={completedExerciseIds}
          />
        )}
      </section>

      <div className="section-break">
        <TodayPlan
          routine={todayRoutine}
          routines={routines}
          loaded={planLoaded}
          progress={planState}
          onSelect={selectFromPlan}
          onApply={(routineId) => assignRoutine(todayISO(), routineId)}
          onClear={() => unassignDate(todayISO())}
        />
      </div>
    </main>
  )
}

export default Home
