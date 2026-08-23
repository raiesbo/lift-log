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

function Home() {
  const { todaySets, loadToday, addSet } = useWorkoutStore()
  const catalogGroups = useMemo(() => groupExercisesByMuscle(), [])
  const exerciseGroups = useMemo(() => groupSetsByExercise(todaySets), [todaySets])

  const [exerciseTypeId, setExerciseTypeId] = useState(EXERCISE_CATALOG[0].id)
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')

  useEffect(() => {
    loadToday()
  }, [loadToday])

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    const weightValue = Number(weight)
    const repsValue = Number(reps)
    if (!exerciseTypeId || !(weightValue >= 0) || !(repsValue > 0)) return

    addSet(exerciseTypeId, weightValue, repsValue)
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
        <h2>Today&apos;s workout</h2>

        {exerciseGroups.length === 0 ? (
          <p className="empty">No exercises logged yet.</p>
        ) : (
          <div className="exercise-groups">
            {exerciseGroups.map((group) => (
              <article key={group.exerciseTypeId} className="exercise-group">
                <h3>{exerciseName(group.exerciseTypeId)}</h3>
                <ul className="set-list">
                  {group.sets.map((workoutSet, index) => (
                    <li key={workoutSet.id}>
                      <span className="set-index">Set {index + 1}</span>
                      <span className="set-value">
                        {workoutSet.weight}kg × {workoutSet.reps}
                      </span>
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
