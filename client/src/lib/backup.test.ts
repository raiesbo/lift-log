import { describe, expect, it } from 'vitest'
import type { CustomExercise, Routine, Workout, WorkoutSet } from '../types/workout'
import { backupFilename, backupVersion, parseBackup } from './backup'

function workout(id: string, date: string, routineId?: string): Workout {
  return routineId === undefined ? { id, date } : { id, date, routineId }
}

function set(id: string, workoutId: string): WorkoutSet {
  return { id, workoutId, exerciseTypeId: 'squat', weight: 100, reps: 5, createdAt: 0 }
}

function routine(id: string): Routine {
  return { id, name: 'Full Body', exercises: [{ exerciseTypeId: 'squat' }], createdAt: 0, updatedAt: 0 }
}

function serialize(overrides: Record<string, unknown>): string {
  return JSON.stringify({
    format: 'lift-log-backup',
    version: 2,
    exportedAt: '2026-03-07T10:00:00.000Z',
    workouts: [],
    sets: [],
    routines: [],
    ...overrides,
  })
}

describe('backupFilename', () => {
  it('names the file after the local date', () => {
    expect(backupFilename(new Date(2026, 2, 7))).toBe('lift-log-2026-03-07.json')
  })
})

describe('parseBackup', () => {
  it('accepts a well-formed current backup', () => {
    const parsed = parseBackup(
      serialize({ workouts: [workout('w1', '2026-03-02', 'full-body')], sets: [set('s1', 'w1')], routines: [routine('full-body')] }),
    )

    expect(parsed.version).toBe(2)
    expect(parsed.workouts).toHaveLength(1)
    expect(parsed.sets).toHaveLength(1)
    expect(parsed.routines).toHaveLength(1)
  })

  it('rejects a file that is not JSON', () => {
    expect(() => parseBackup('not json')).toThrow("That file isn't valid JSON.")
  })

  it('rejects a file that is not a Lift Log backup', () => {
    expect(() => parseBackup(JSON.stringify({ format: 'something-else' }))).toThrow(
      "That doesn't look like a Lift Log backup.",
    )
  })

  it('rejects a backup from a newer version', () => {
    expect(() => parseBackup(serialize({ version: 5 }))).toThrow('That backup was made by a newer version')
  })

  it.each([
    ['a negative weight', { weight: -5 }],
    ['a fractional rep count', { reps: 5.5 }],
    ['zero reps', { reps: 0 }],
  ])('rejects a set with %s', (_, override) => {
    const raw = serialize({ workouts: [workout('w1', '2026-03-02')], sets: [{ ...set('s1', 'w1'), ...override }] })
    expect(() => parseBackup(raw)).toThrow('malformed set records')
  })

  it('accepts a bodyweight set with no added weight', () => {
    const raw = serialize({ workouts: [workout('w1', '2026-03-02')], sets: [{ ...set('s1', 'w1'), weight: 0 }] })
    expect(parseBackup(raw).sets).toHaveLength(1)
  })

  describe('the v1 gate', () => {
    it('restores a v1 backup, defaulting routines to an empty list', () => {
      const raw = JSON.stringify({
        format: 'lift-log-backup',
        version: 1,
        exportedAt: '2025-01-01T00:00:00.000Z',
        workouts: [workout('w1', '2026-03-02')],
        sets: [set('s1', 'w1')],
      })

      expect(parseBackup(raw).routines).toEqual([])
    })

    it('refuses a v1 backup whose workout points at a routine it cannot contain', () => {
      const raw = JSON.stringify({
        format: 'lift-log-backup',
        version: 1,
        exportedAt: '2025-01-01T00:00:00.000Z',
        workouts: [workout('w1', '2026-03-02', 'full-body')],
        sets: [],
      })

      expect(() => parseBackup(raw)).toThrow('That backup has workouts pointing at a routine it does not contain.')
    })
  })

  describe('malformed records', () => {
    it('rejects a workout missing a date', () => {
      expect(() => parseBackup(serialize({ workouts: [{ id: 'w1' }] }))).toThrow('malformed workout records')
    })

    it('rejects a set missing reps', () => {
      expect(() =>
        parseBackup(serialize({ workouts: [workout('w1', '2026-03-02')], sets: [{ id: 's1', workoutId: 'w1', exerciseTypeId: 'squat', weight: 100, createdAt: 0 }] })),
      ).toThrow('malformed set records')
    })

    it('rejects a routine whose exercises are bare strings', () => {
      expect(() =>
        parseBackup(serialize({ routines: [{ id: 'r1', name: 'R', exercises: ['squat'], createdAt: 0, updatedAt: 0 }] })),
      ).toThrow('malformed routine records')
    })
  })

  describe('integrity', () => {
    it('rejects two workouts on the same day, which the unique date index would fail on', () => {
      expect(() => parseBackup(serialize({ workouts: [workout('w1', '2026-03-02'), workout('w2', '2026-03-02')] }))).toThrow(
        'more than one workout on the same day',
      )
    })

    it('rejects duplicate workout ids', () => {
      expect(() => parseBackup(serialize({ workouts: [workout('w1', '2026-03-02'), workout('w1', '2026-03-03')] }))).toThrow(
        'more than one workout with the same id',
      )
    })

    it('rejects duplicate set ids', () => {
      expect(() =>
        parseBackup(serialize({ workouts: [workout('w1', '2026-03-02')], sets: [set('s1', 'w1'), set('s1', 'w1')] })),
      ).toThrow('more than one set with the same id')
    })

    it('rejects duplicate routine ids', () => {
      expect(() => parseBackup(serialize({ routines: [routine('r1'), routine('r1')] }))).toThrow(
        'more than one routine with the same id',
      )
    })

    it('rejects an orphan set, which would restore invisibly', () => {
      expect(() => parseBackup(serialize({ workouts: [], sets: [set('s1', 'missing')] }))).toThrow(
        'sets belonging to a workout it does not contain',
      )
    })

    it('rejects a dangling routineId', () => {
      expect(() => parseBackup(serialize({ workouts: [workout('w1', '2026-03-02', 'gone')] }))).toThrow(
        'workouts pointing at a routine it does not contain',
      )
    })
  })

  describe('routine targets', () => {
    const withTargets = (exercise: Record<string, unknown>) => ({
      routines: [{ id: 'r1', name: 'Legs', exercises: [exercise], createdAt: 1, updatedAt: 1 }],
    })
    const parseEntry = (exercise: Record<string, unknown>) =>
      parseBackup(serialize(withTargets(exercise))).routines[0].exercises[0]

    it('accepts an exercise with no targets at all', () => {
      expect(parseEntry({ exerciseTypeId: 'squat' })).toEqual({ exerciseTypeId: 'squat' })
    })

    it('accepts a list of prescribed sets', () => {
      const entry = { exerciseTypeId: 'squat', targets: [{ reps: 12, weight: 60 }, { reps: 8, weight: 80 }] }
      expect(parseEntry(entry)).toEqual(entry)
    })

    it('accepts a set that prescribes no numbers — "three sets, unspecified"', () => {
      const entry = { exerciseTypeId: 'chest-dip', targets: [{}, {}, {}] }
      expect(parseEntry(entry)).toEqual(entry)
    })

    it('accepts each number independently', () => {
      expect(parseEntry({ exerciseTypeId: 'squat', targets: [{ reps: 5 }] })).toEqual({
        exerciseTypeId: 'squat',
        targets: [{ reps: 5 }],
      })
      expect(parseEntry({ exerciseTypeId: 'squat', targets: [{ weight: 100 }] })).toEqual({
        exerciseTypeId: 'squat',
        targets: [{ weight: 100 }],
      })
    })

    it('rejects a rep count that is not a whole positive number', () => {
      for (const bad of [0, -1, 2.5, '3', null]) {
        expect(() => parseEntry({ exerciseTypeId: 'squat', targets: [{ reps: bad }] })).toThrow()
      }
    })

    it('allows a zero target weight, since that is a real bodyweight prescription', () => {
      const entry = { exerciseTypeId: 'push-up', targets: [{ weight: 0 }] }
      expect(parseEntry(entry)).toEqual(entry)
    })

    it('rejects a negative or unreadable target weight', () => {
      for (const bad of [-1, '100', null]) {
        expect(() => parseEntry({ exerciseTypeId: 'squat', targets: [{ weight: bad }] })).toThrow()
      }
    })

    it('rejects targets that are not a list of objects', () => {
      expect(() => parseEntry({ exerciseTypeId: 'squat', targets: 3 })).toThrow()
      expect(() => parseEntry({ exerciseTypeId: 'squat', targets: [5] })).toThrow()
      expect(() => parseEntry({ exerciseTypeId: 'squat', targets: [null] })).toThrow()
    })
  })

  describe('settings', () => {
    it('leaves settings undefined when the backup has none', () => {
      expect(parseBackup(serialize({})).settings).toBeUndefined()
    })

    it('keeps a positive bodyweight', () => {
      expect(parseBackup(serialize({ settings: { bodyweight: 78.5 } })).settings).toEqual({ bodyweight: 78.5 })
    })

    it('normalizes a non-positive or non-numeric bodyweight to null', () => {
      expect(parseBackup(serialize({ settings: { bodyweight: 0 } })).settings).toEqual({ bodyweight: null })
      expect(parseBackup(serialize({ settings: { bodyweight: -5 } })).settings).toEqual({ bodyweight: null })
      expect(parseBackup(serialize({ settings: { bodyweight: '80' } })).settings).toEqual({ bodyweight: null })
      expect(parseBackup(serialize({ settings: {} })).settings).toEqual({ bodyweight: null })
    })

    it('carries the weight unit', () => {
      expect(parseBackup(serialize({ settings: { bodyweight: 80, unit: 'lb' } })).settings).toEqual({
        bodyweight: 80,
        unit: 'lb',
      })
    })

    it('omits the unit rather than defaulting it, so a file without one leaves the device alone', () => {
      expect(parseBackup(serialize({ settings: { bodyweight: 80 } })).settings).not.toHaveProperty('unit')
      expect(parseBackup(serialize({ settings: { bodyweight: 80, unit: 'stone' } })).settings).not.toHaveProperty(
        'unit',
      )
    })
  })

  describe('custom exercises', () => {
    const custom = {
      id: 'custom-1',
      name: 'Paused Bench',
      muscleGroup: 'chest',
      equipment: 'barbell',
      createdAt: 1,
    }

    it('reads a file written before them as having none', () => {
      expect(parseBackup(serialize({})).customExercises).toEqual([])
    })

    it('carries them from a version 3 file', () => {
      expect(parseBackup(serialize({ version: 3, customExercises: [custom] })).customExercises).toEqual([custom])
    })

    it('carries an assisted one from a version 4 file', () => {
      const assisted = { ...custom, equipment: 'assisted-machine' }
      expect(parseBackup(serialize({ version: 4, customExercises: [assisted] })).customExercises).toEqual([assisted])
    })

    it('writes the oldest version that can carry them', () => {
      const barbell = custom as CustomExercise
      const assisted: CustomExercise = { ...barbell, id: 'custom-2', equipment: 'assisted-machine' }
      expect(backupVersion([])).toBe(2)
      expect(backupVersion([barbell])).toBe(3)
      expect(backupVersion([barbell, assisted])).toBe(4)
    })

    it('refuses one that could shadow a catalog exercise', () => {
      expect(() => parseBackup(serialize({ customExercises: [{ ...custom, id: 'bench-press' }] }))).toThrow(
        'malformed custom exercises',
      )
    })

    it('refuses an unknown muscle group or equipment, or a blank name', () => {
      for (const bad of [{ muscleGroup: 'neck' }, { equipment: 'trebuchet' }, { name: '  ' }]) {
        expect(() => parseBackup(serialize({ customExercises: [{ ...custom, ...bad }] }))).toThrow(
          'malformed custom exercises',
        )
      }
    })

    it('refuses a repeated id', () => {
      expect(() => parseBackup(serialize({ customExercises: [custom, custom] }))).toThrow('same id')
    })
  })

  describe('bodyweight log', () => {
    it('carries the weigh-ins, sorted and cleaned', () => {
      const settings = parseBackup(
        serialize({
          settings: {
            bodyweight: 79,
            bodyweightLog: [
              { date: '2026-04-01', weight: 79 },
              { date: '2026-03-01', weight: 81 },
              { date: 'not-a-date', weight: 80 },
            ],
          },
        }),
      ).settings

      expect(settings?.bodyweightLog).toEqual([
        { date: '2026-03-01', weight: 81 },
        { date: '2026-04-01', weight: 79 },
      ])
    })

    it('omits the log from a file that predates it, so the restore falls back to the single value', () => {
      expect(parseBackup(serialize({ settings: { bodyweight: 80 } })).settings).not.toHaveProperty('bodyweightLog')
    })
  })

  describe('favorites', () => {
    it('leaves favorites absent when the backup has none, so a restore keeps the device list', () => {
      expect(parseBackup(serialize({})).favorites).toBeUndefined()
    })

    it('carries the list, including an empty one — "none" is a real value', () => {
      expect(parseBackup(serialize({ favorites: ['squat', 'bench-press'] })).favorites).toEqual([
        'squat',
        'bench-press',
      ])
      expect(parseBackup(serialize({ favorites: [] })).favorites).toEqual([])
    })

    it('keeps an id the catalog has never heard of, like it keeps an unknown exerciseTypeId', () => {
      expect(parseBackup(serialize({ favorites: ['zercher-hold'] })).favorites).toEqual(['zercher-hold'])
    })

    it('rejects a list that is not strings', () => {
      expect(() => parseBackup(serialize({ favorites: 'squat' }))).toThrow('malformed favorites list')
      expect(() => parseBackup(serialize({ favorites: [{ id: 'squat' }] }))).toThrow('malformed favorites list')
    })
  })

  it('falls back to an empty exportedAt rather than carrying a non-string through', () => {
    expect(parseBackup(serialize({ exportedAt: 12345 })).exportedAt).toBe('')
  })
})
