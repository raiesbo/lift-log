import { afterEach, describe, expect, it } from 'vitest'
import { EXERCISE_CATALOG } from '../data/exercises'
import type { CustomExercise } from '../types/workout'
import {
  allExercises,
  defaultExerciseId,
  favoriteExercises,
  getExercise,
  groupExercisesByMuscle,
  isBodyweightExercise,
  isCustomExercise,
  loadModelOf,
  registerCustomExercises,
} from './exerciseCatalog'

describe('favoriteExercises', () => {
  it('returns catalog order, not the order they were starred', () => {
    const [first, , third] = EXERCISE_CATALOG
    const ids = favoriteExercises(new Set([third.id, first.id])).map((exercise) => exercise.id)

    expect(ids).toEqual([first.id, third.id])
  })

  it('drops an id the catalog has never heard of rather than rendering a hole', () => {
    const [first] = EXERCISE_CATALOG

    expect(favoriteExercises(new Set(['zercher-hold', first.id]))).toEqual([first])
  })

  it('is empty when nothing is favorited', () => {
    expect(favoriteExercises(new Set())).toEqual([])
  })
})

describe('defaultExerciseId', () => {
  it('falls back to the catalog when nothing is favorited', () => {
    expect(defaultExerciseId(new Set())).toBe(EXERCISE_CATALOG[0].id)
  })

  it('opens on the first favorite in catalog order, not the order they were starred', () => {
    const [, second, third] = EXERCISE_CATALOG

    expect(defaultExerciseId(new Set([third.id, second.id]))).toBe(second.id)
  })

  it('ignores an id the catalog has never heard of', () => {
    expect(defaultExerciseId(new Set(['zercher-hold']))).toBe(EXERCISE_CATALOG[0].id)
  })
})

describe('the custom exercise registry', () => {
  const pausedBench: CustomExercise = {
    id: 'custom-paused-bench',
    name: 'Paused Bench',
    muscleGroup: 'chest',
    equipment: 'barbell',
    createdAt: 1,
  }
  const ringPushUp: CustomExercise = {
    id: 'custom-ring-push-up',
    name: 'Ring Push Up',
    muscleGroup: 'chest',
    equipment: 'bodyweight',
    createdAt: 2,
  }

  afterEach(() => registerCustomExercises([]))

  it('makes a registered exercise readable by every lookup', () => {
    registerCustomExercises([pausedBench, ringPushUp])

    expect(getExercise(pausedBench.id)).toEqual(pausedBench)
    expect(isCustomExercise(pausedBench.id)).toBe(true)
    expect(isBodyweightExercise(ringPushUp.id)).toBe(true)
  })

  it('lists them after the catalog, inside their muscle group', () => {
    registerCustomExercises([pausedBench])

    expect(allExercises().at(-1)).toEqual(pausedBench)
    expect(groupExercisesByMuscle().get('chest')?.at(-1)).toEqual(pausedBench)
  })

  it('lets one be a favorite and a picker default', () => {
    registerCustomExercises([pausedBench])

    expect(favoriteExercises(new Set([pausedBench.id]))).toEqual([pausedBench])
    expect(defaultExerciseId(new Set([pausedBench.id]))).toBe(pausedBench.id)
  })

  it('reads its load model from its equipment, like a catalog entry', () => {
    const assistedRow: CustomExercise = { ...pausedBench, id: 'custom-assisted-row', equipment: 'assisted-machine' }
    registerCustomExercises([pausedBench, ringPushUp, assistedRow])

    expect(loadModelOf(pausedBench.id)).toBe('external')
    expect(loadModelOf(ringPushUp.id)).toBe('bodyweight')
    expect(loadModelOf(assistedRow.id)).toBe('assisted')
  })

  it('forgets one that is no longer registered', () => {
    registerCustomExercises([pausedBench])
    registerCustomExercises([])

    expect(getExercise(pausedBench.id)).toBeUndefined()
    expect(isCustomExercise(pausedBench.id)).toBe(false)
  })
})

describe('loadModelOf', () => {
  it('reads the catalog: pull-ups stay external, assisted machines subtract', () => {
    expect(loadModelOf('push-up')).toBe('bodyweight')
    expect(loadModelOf('pull-up')).toBe('external')
    expect(loadModelOf('assisted-pull-up')).toBe('assisted')
    expect(loadModelOf('assisted-dip')).toBe('assisted')
    expect(loadModelOf('not-in-catalog')).toBe('external')
  })
})
