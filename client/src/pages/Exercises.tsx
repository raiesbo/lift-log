import ExerciseImage from '../components/ExerciseImage'
import { EXERCISE_CATALOG } from '../data/exercises'
import { EQUIPMENT_LABELS, groupExercisesByMuscle, MUSCLE_GROUP_LABELS } from '../lib/exerciseCatalog'
import './Exercises.css'

const CATALOG_GROUPS = [...groupExercisesByMuscle().entries()]

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

function Exercises() {
  return (
    <main className="page">
      <header className="page-head">
        <h1>Exercises</h1>
        <p>{EXERCISE_CATALOG.length} movements you can log, grouped by what they train.</p>
      </header>

      <div className="exercise-library-groups">
        {CATALOG_GROUPS.map(([group, exercises]) => (
          <details key={group} className="placard exercise-library-group">
            <summary className="exercise-library-summary">
              <ChevronIcon />
              <h2>{MUSCLE_GROUP_LABELS[group]}</h2>
              <span className="exercise-library-count">{exercises.length}</span>
            </summary>

            <ul className="exercise-library-grid">
              {exercises.map((exercise) => (
                <li key={exercise.id}>
                  <ExerciseImage exerciseTypeId={exercise.id} size="lg" />
                  <span className="exercise-library-name">{exercise.name}</span>
                  <span className="equipment-badge">{EQUIPMENT_LABELS[exercise.equipment]}</span>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </main>
  )
}

export default Exercises
