import { useEffect, useMemo, useRef, useState } from 'react'
import ExerciseImage from '../components/ExerciseImage'
import ExerciseOptions from '../components/ExerciseOptions'
import SessionSets from '../components/SessionSets'
import TodayPlan from '../components/TodayPlan'
import { EXERCISE_CATALOG } from '../data/exercises'
import { isBodyweightExercise } from '../lib/exerciseCatalog'
import { groupSetsByExercise } from '../lib/groupSets'
import { formatLoad } from '../lib/load'
import { todayISO } from '../lib/workoutDay'
import { usePlanStore } from '../store/planStore'
import { useWorkoutStore } from '../store/workoutStore'
import './Home.css'

function formatSessionDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function todayLabel(): string {
  return new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
}

function EmptyStateIcon() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 6.5l11 11M4 9l3-3 2 2-3 3-2-2zM15 20l3-3-2-2-3 3 2 2zM17.5 6.5l-1.6 1.6M6.5 17.5l1.6-1.6" />
    </svg>
  )
}

function Home() {
  const { todaySets, todayRoutine, lastSessionSets, lastSessionDate, loadToday, addSet, removeSet, loadLastSession } =
    useWorkoutStore()
  const routines = usePlanStore((state) => state.routines)
  const loadPlan = usePlanStore((state) => state.loadPlan)
  // Planning today goes through `planStore` so the Plan page's schedule stays in step; it calls
  // `loadToday()` back into `workoutStore` for us.
  const assignRoutine = usePlanStore((state) => state.assignRoutine)
  const unassignDate = usePlanStore((state) => state.unassignDate)
  const exerciseGroups = useMemo(() => groupSetsByExercise(todaySets), [todaySets])
  const doneIds = useMemo(() => new Set(todaySets.map((workoutSet) => workoutSet.exerciseTypeId)), [todaySets])

  const [exerciseTypeId, setExerciseTypeId] = useState(EXERCISE_CATALOG[0].id)
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [justAddedId, setJustAddedId] = useState<string | null>(null)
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

  useEffect(() => {
    if (!justAddedId) return
    const timeout = setTimeout(() => setJustAddedId(null), 1200)
    return () => clearTimeout(timeout)
  }, [justAddedId])

  /**
   * The only way to change the selected exercise. `weight` means total load on one side of the
   * bodyweight boundary and added load on the other, so an unsubmitted value must not cross it —
   * every caller goes through here rather than `setExerciseTypeId`.
   */
  function selectExercise(nextId: string) {
    if (isBodyweightExercise(nextId) !== isBodyweight) setWeight('')
    setExerciseTypeId(nextId)
  }

  function selectFromPlan(nextId: string) {
    selectExercise(nextId)
    // Inside a tap handler, so iOS treats it as a user gesture and opens the keyboard.
    weightInput.current?.focus()
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    // Blank weight is only meaningful for bodyweight exercises, where it means "no added weight".
    if (!isBodyweight && weight === '') return

    const weightValue = weight === '' ? 0 : Number(weight)
    const repsValue = Number(reps)
    if (!exerciseTypeId || !Number.isFinite(weightValue) || weightValue < 0 || !(repsValue > 0)) return

    await addSet(exerciseTypeId, weightValue, repsValue)
    setJustAddedId(exerciseTypeId)
    setWeight('')
    setReps('')
  }

  return (
    <main className="home">
      <section className="card log-card">
        <h1>Log a set</h1>

        <form className="log-form" onSubmit={handleSubmit}>
          <label>
            Exercise
            {/*
              A native <select> can't show images inside its options on Safari or Firefox (see the
              comment in ExerciseOptions), so the picture sits alongside the closed select instead —
              enough to confirm the variant you landed on without displacing the inputs below it.
            */}
            <div className="exercise-field">
              <ExerciseImage exerciseTypeId={exerciseTypeId} size="md" />
              <select
                className="control exercise-select"
                value={exerciseTypeId}
                onChange={(event) => selectExercise(event.target.value)}
              >
                <ExerciseOptions />
              </select>
            </div>
          </label>

          {lastSessionSets.length > 0 && lastSessionDate && (
            <div className="last-session">
              <span className="last-session-label">Last time ({formatSessionDate(lastSessionDate)})</span>
              <ul className="last-session-sets">
                {lastSessionSets.map((workoutSet) => (
                  <li key={workoutSet.id}>
                    {formatLoad(workoutSet.exerciseTypeId, workoutSet.weight)} × {workoutSet.reps}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="log-form-row">
            <label>
              Weight (kg)
              <input
                ref={weightInput}
                className="control"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.5"
                value={weight}
                onChange={(event) => setWeight(event.target.value)}
                required={!isBodyweight}
              />
            </label>

            <label>
              Reps
              <input
                className="control"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={reps}
                onChange={(event) => setReps(event.target.value)}
                required
              />
            </label>
          </div>

          <button type="submit" className="btn is-primary">
            Add set
          </button>
        </form>
      </section>

      <TodayPlan
        routine={todayRoutine}
        routines={routines}
        doneIds={doneIds}
        onSelect={selectFromPlan}
        onApply={(routineId) => assignRoutine(todayISO(), routineId)}
        onClear={() => unassignDate(todayISO())}
      />

      <section className="card workout-card">
        <h2>
          Today&apos;s workout <span className="workout-card-date">· {todayLabel()}</span>
        </h2>

        {exerciseGroups.length === 0 ? (
          <div className="empty">
            <EmptyStateIcon />
            <p>Nothing logged yet — pick an exercise above and add your first set.</p>
          </div>
        ) : (
          <SessionSets exerciseGroups={exerciseGroups} onRemoveSet={removeSet} highlightId={justAddedId} />
        )}
      </section>
    </main>
  )
}

export default Home
