import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import ExerciseImage from '../components/ExerciseImage'
import { EXERCISE_CATALOG } from '../data/exercises'
import { EQUIPMENT_LABELS, getExercise, groupExercisesByMuscle, MUSCLE_GROUP_LABELS } from '../lib/exerciseCatalog'
import type { MuscleGroup } from '../types/workout'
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
  const [searchParams] = useSearchParams()

  /*
   * `?exercise` names what the Log page is currently loaded with, so the page opens on the shelf
   * you were already standing at rather than on seven shut drawers. It seeds the open set and is
   * not read again: from here on the drawers are yours to open and close.
   */
  const [openGroups, setOpenGroups] = useState<Set<MuscleGroup>>(() => {
    const group = getExercise(searchParams.get('exercise') ?? '')?.muscleGroup
    return new Set(group ? [group] : [])
  })

  function toggleGroup(group: MuscleGroup, open: boolean) {
    setOpenGroups((current) => {
      const next = new Set(current)
      if (open) next.add(group)
      else next.delete(group)
      return next
    })
  }

  return (
    <main className="page">
      <header className="page-head">
        <h1>Exercises</h1>
        <p>{EXERCISE_CATALOG.length} movements you can log, grouped by what they train. Pick one to load it.</p>
      </header>

      <div className="exercise-library-groups">
        {CATALOG_GROUPS.map(([group, exercises]) => (
          <details
            key={group}
            className="placard exercise-library-group"
            open={openGroups.has(group)}
            onToggle={(event) => toggleGroup(group, event.currentTarget.open)}
          >
            <summary className="exercise-library-summary">
              <ChevronIcon />
              <h2>{MUSCLE_GROUP_LABELS[group]}</h2>
              <span className="exercise-library-count">{exercises.length}</span>
            </summary>

            {/*
              * The library selects and navigates; it never logs. That keeps
              * `getOrCreateWorkoutForDate` with the single caller it has always had, and it is why
              * an entry's destination is the Log page rather than a set written from here.
              */}
            <ul className="exercise-library-grid">
              {exercises.map((exercise) => (
                <li key={exercise.id}>
                  <Link className="exercise-library-card" to={`/?exercise=${encodeURIComponent(exercise.id)}`}>
                    <ExerciseImage exerciseTypeId={exercise.id} size="lg" />
                    <span className="exercise-library-name">{exercise.name}</span>
                    <span className="equipment-badge">{EQUIPMENT_LABELS[exercise.equipment]}</span>
                  </Link>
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
