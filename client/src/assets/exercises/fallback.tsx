import type { MuscleGroup } from '../../types/workout'
import { Body, Head, Highlight, type ExerciseArt } from './primitives'

function torso() {
  return (
    <>
      <Head cx={32} cy={11} r={5} />
      <Body d="M25 20L27 39H37L39 20Z" />
      <Body d="M24 20L20 33L19 43" />
      <Body d="M40 20L44 33L45 43" />
      <Body d="M28 39L27 53" />
      <Body d="M36 39L37 53" />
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
      {muscleGroup && REGION_HIGHLIGHTS[muscleGroup].map((d) => <Highlight key={d} d={d} />)}
    </>
  )
}

export const FALLBACK_ART = Object.fromEntries(
  (Object.keys(REGION_HIGHLIGHTS) as MuscleGroup[]).map((group) => [group, build(group)]),
) as Record<MuscleGroup, ExerciseArt>

export const UNKNOWN_ART = build(undefined)
