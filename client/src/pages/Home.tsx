import { useEffect, useMemo, useState } from 'react'
import { EXERCISE_CATALOG } from '../data/exercises'
import { groupSetsByExercise } from '../lib/groupSets'
import { useWorkoutStore } from '../store/workoutStore'
import type { MuscleGroup } from '../types/workout'
import './Home.css'

const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest',
  back: 'Back',
  legs: 'Legs',
  shoulders: 'Shoulders',
  arms: 'Arms',
  core: 'Core',
  'full-body': 'Full Body',
}

function groupExercisesByMuscle() {
  const groups = new Map<MuscleGroup, typeof EXERCISE_CATALOG>()
  for (const exercise of EXERCISE_CATALOG) {
    const group = groups.get(exercise.muscleGroup) ?? []
    group.push(exercise)
    groups.set(exercise.muscleGroup, group)
  }
  return groups
}

function formatSessionDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function todayLabel(): string {
  return new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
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
      <path d="M6.5 6.5l11 11M4 9l3-3 2 2-3 3-2-2zM15 20l3-3-2-2-3 3 2 2zM17.5 6.5l-1.6 1.6M6.5 17.5l1.6-1.6" />
    </svg>
  )
}

function Home() {
  const { todaySets, lastSessionSets, lastSessionDate, loadToday, addSet, removeSet, loadLastSession } =
    useWorkoutStore()
  const catalogGroups = useMemo(() => groupExercisesByMuscle(), [])
  const exerciseGroups = useMemo(() => groupSetsByExercise(todaySets), [todaySets])

  const [exerciseTypeId, setExerciseTypeId] = useState(EXERCISE_CATALOG[0].id)
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [justAddedId, setJustAddedId] = useState<string | null>(null)

  useEffect(() => {
    loadToday()
  }, [loadToday])

  useEffect(() => {
    loadLastSession(exerciseTypeId)
  }, [exerciseTypeId, loadLastSession])

  useEffect(() => {
    if (!justAddedId) return
    const timeout = setTimeout(() => setJustAddedId(null), 1200)
    return () => clearTimeout(timeout)
  }, [justAddedId])

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    const weightValue = Number(weight)
    const repsValue = Number(reps)
    if (!exerciseTypeId || !(weightValue >= 0) || !(repsValue > 0)) return

    await addSet(exerciseTypeId, weightValue, repsValue)
    setJustAddedId(exerciseTypeId)
    setWeight('')
    setReps('')
  }

  function exerciseName(id: string) {
    return EXERCISE_CATALOG.find((exercise) => exercise.id === id)?.name ?? 'Unknown exercise'
  }

  return (
    <main className="home">
      <section className="card log-card">
        <h1>Log a set</h1>

        <form className="log-form" onSubmit={handleSubmit}>
          <label>
            Exercise
            <select value={exerciseTypeId} onChange={(event) => setExerciseTypeId(event.target.value)}>
              {[...catalogGroups.entries()].map(([group, exercises]) => (
                <optgroup key={group} label={MUSCLE_GROUP_LABELS[group]}>
                  {exercises.map((exercise) => (
                    <option key={exercise.id} value={exercise.id}>
                      {exercise.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          {lastSessionSets.length > 0 && lastSessionDate && (
            <div className="last-session">
              <span className="last-session-label">Last time ({formatSessionDate(lastSessionDate)})</span>
              <ul className="last-session-sets">
                {lastSessionSets.map((workoutSet) => (
                  <li key={workoutSet.id}>
                    {workoutSet.weight}kg × {workoutSet.reps}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="log-form-row">
            <label>
              Weight (kg)
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.5"
                value={weight}
                onChange={(event) => setWeight(event.target.value)}
                required
              />
            </label>

            <label>
              Reps
              <input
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

          <button type="submit">Add set</button>
        </form>
      </section>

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
          <div className="exercise-groups">
            {exerciseGroups.map((group) => (
              <article key={group.exerciseTypeId} className="exercise-group">
                <h3>{exerciseName(group.exerciseTypeId)}</h3>
                <ul className="set-list">
                  {group.sets.map((workoutSet, index) => (
                    <li key={workoutSet.id} className={workoutSet.id === justAddedId ? 'is-new' : ''}>
                      <span className="set-badge">{index + 1}</span>
                      <span className="set-value">
                        {workoutSet.weight}kg × {workoutSet.reps}
                      </span>
                      <button
                        type="button"
                        className="set-remove"
                        onClick={() => removeSet(workoutSet.id)}
                        aria-label={`Remove set ${index + 1} of ${exerciseName(group.exerciseTypeId)}`}
                      >
                        <RemoveIcon />
                      </button>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default Home
