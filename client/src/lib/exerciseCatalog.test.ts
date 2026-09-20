import { describe, expect, it } from 'vitest'
import { EXERCISE_CATALOG } from '../data/exercises'
import { favoriteExercises } from './exerciseCatalog'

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
