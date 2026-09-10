/*
 * The floor under the illustrated tier in `art/`: a plain body with one region washed in.
 * Reached only through `getExerciseArt`, and every catalog id now has an illustration — so what
 * arrives here is an id from a restored backup (`lib/backup.ts` deliberately does not validate
 * `exerciseTypeId` against the catalog) or a catalog entry added before anyone drew it.
 *
 * Canvas is `viewBox="0 0 64 64"` and the <svg> root and stroke settings live on `ExerciseImage`,
 * so an entry returns only the inner elements. No colours here: line work inherits `currentColor`
 * and the washed region is styled by `.exercise-art-highlight` in `ExerciseImage.css`.
 */
import type { ReactNode } from 'react'
import type { MuscleGroup } from '../../types/workout'

export type ExerciseArt = () => ReactNode

function torso() {
  return (
    <>
      <circle className="exercise-art-head" cx={32} cy={11} r={5} />
      <path d="M25 20L27 39H37L39 20Z" />
      <path d="M24 20L20 33L19 43" />
      <path d="M40 20L44 33L45 43" />
      <path d="M28 39L27 53" />
      <path d="M36 39L37 53" />
    </>
  )
}

const REGION_HIGHLIGHTS: Record<MuscleGroup, string[]> = {
  chest: ['M27 25H37'],
  back: ['M27 27L29 36', 'M37 27L35 36'],
  legs: ['M28 41L27 52', 'M36 41L37 52'],
  shoulders: ['M24 20L20 26', 'M40 20L44 26'],
  arms: ['M20 27L19 39', 'M44 27L45 39'],
  core: ['M29 30H35', 'M29 35H35'],
  'full-body': ['M25 20L27 39H37L39 20'],
}

function build(muscleGroup: MuscleGroup | undefined): ExerciseArt {
  return () => (
    <>
      {torso()}
      {muscleGroup &&
        REGION_HIGHLIGHTS[muscleGroup].map((d) => (
          <path className="exercise-art-highlight" key={d} d={d} />
        ))}
    </>
  )
}

export const FALLBACK_ART = Object.fromEntries(
  (Object.keys(REGION_HIGHLIGHTS) as MuscleGroup[]).map((group) => [group, build(group)]),
) as Record<MuscleGroup, ExerciseArt>

export const UNKNOWN_ART = build(undefined)
