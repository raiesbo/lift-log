import type { Workout, WorkoutSet } from '../types/workout'
import { isBodyweightExercise } from './exerciseCatalog'

/**
 * Past this the Epley estimate stops describing strength and starts describing endurance, so a set
 * of 20 is left out of the estimate rather than allowed to claim a max nobody could lift once.
 */
export const E1RM_MAX_REPS = 12

/** Epley. A single is its own max; a set past `E1RM_MAX_REPS` has no estimate. */
export function estimatedOneRepMax(weight: number, reps: number): number | null {
  if (reps < 1 || reps > E1RM_MAX_REPS || weight <= 0) return null
  if (reps === 1) return weight
  return weight * (1 + reps / 30)
}

/**
 * What a set can beat. A weighted exercise is measured by the load on the bar and by the estimate,
 * which is what credits 100×5 over a previous 100×3. A bodyweight exercise is measured in reps —
 * the same call `trends.ts` makes, since its load is a constant.
 */
export type RecordKind = 'weight' | 'e1rm' | 'reps'

/** The best figures an exercise has reached, each independently — the heaviest set need not be the best estimate. */
export interface PersonalBest {
  weight: number
  e1rm: number
  reps: number
}

type SetFigures = Pick<WorkoutSet, 'exerciseTypeId' | 'weight' | 'reps'>

function withSet(best: PersonalBest | null, workoutSet: SetFigures): PersonalBest {
  return {
    weight: Math.max(best?.weight ?? 0, workoutSet.weight),
    e1rm: Math.max(best?.e1rm ?? 0, estimatedOneRepMax(workoutSet.weight, workoutSet.reps) ?? 0),
    reps: Math.max(best?.reps ?? 0, workoutSet.reps),
  }
}

/** `sets` is one exercise's; `null` when there are none. */
export function bestOf(sets: SetFigures[], start: PersonalBest | null = null): PersonalBest | null {
  return sets.reduce<PersonalBest | null>(withSet, start)
}

/**
 * Below this an estimate is float noise, not a heavier lift: 100×3 comes out at 110.00000000000001,
 * and two sets that tie on paper must not split on the last bit.
 */
const TIE_TOLERANCE = 1e-6

/** Strictly beating, so repeating last week's best is not a record. */
export function recordKinds(workoutSet: SetFigures, best: PersonalBest | null): RecordKind[] {
  if (!best) return []
  if (isBodyweightExercise(workoutSet.exerciseTypeId)) return workoutSet.reps > best.reps ? ['reps'] : []

  const kinds: RecordKind[] = []
  if (workoutSet.weight > best.weight) kinds.push('weight')
  const e1rm = estimatedOneRepMax(workoutSet.weight, workoutSet.reps)
  if (e1rm !== null && e1rm > best.e1rm + TIE_TOLERANCE) kinds.push('e1rm')
  return kinds
}

/**
 * Which of one exercise's sets on one day were records when they were lifted: each is measured
 * against every earlier day (`prior`) and the sets before it that day, so a ramp that passes the
 * old best twice is marked twice, and a set that was later beaten keeps its mark.
 *
 * **No history, no records.** With nothing on an earlier day, every set of a first session would
 * beat the one before it — a warm-up ramp would read as a string of records — so the day that
 * establishes a baseline is not marked at all.
 */
export function markRecords(sets: WorkoutSet[], prior: PersonalBest | null): Map<string, RecordKind[]> {
  const marks = new Map<string, RecordKind[]>()
  if (!prior) return marks

  let best = prior
  for (const workoutSet of [...sets].sort((a, b) => a.createdAt - b.createdAt)) {
    const kinds = recordKinds(workoutSet, best)
    if (kinds.length > 0) marks.set(workoutSet.id, kinds)
    best = withSet(best, workoutSet)
  }
  return marks
}

export interface DatedRecord {
  date: string
  weight: number
  reps: number
}

/** An exercise's all-time bests, each with the set and day that holds it. The earliest day wins a tie. */
export interface ExerciseRecords {
  heaviest: DatedRecord | null
  e1rm: (DatedRecord & { value: number }) | null
  mostReps: DatedRecord | null
}

export function exerciseRecords(sets: WorkoutSet[], workoutsById: Map<string, Workout>): ExerciseRecords {
  const records: ExerciseRecords = { heaviest: null, e1rm: null, mostReps: null }

  const dated = sets
    .map((workoutSet) => ({ workoutSet, date: workoutsById.get(workoutSet.workoutId)?.date }))
    .filter((entry): entry is { workoutSet: WorkoutSet; date: string } => !!entry.date)
    .sort((a, b) => a.date.localeCompare(b.date) || a.workoutSet.createdAt - b.workoutSet.createdAt)

  for (const { workoutSet, date } of dated) {
    const entry = { date, weight: workoutSet.weight, reps: workoutSet.reps }
    const { heaviest, e1rm, mostReps } = records

    if (
      !heaviest ||
      workoutSet.weight > heaviest.weight ||
      (workoutSet.weight === heaviest.weight && workoutSet.reps > heaviest.reps)
    ) {
      records.heaviest = entry
    }

    const estimate = estimatedOneRepMax(workoutSet.weight, workoutSet.reps)
    if (estimate !== null && (!e1rm || estimate > e1rm.value + TIE_TOLERANCE)) records.e1rm = { ...entry, value: estimate }

    if (
      !mostReps ||
      workoutSet.reps > mostReps.reps ||
      (workoutSet.reps === mostReps.reps && workoutSet.weight > mostReps.weight)
    ) {
      records.mostReps = entry
    }
  }

  return records
}

/** A mark that exists only because of the estimate — 100×5 after 100×3 — rather than a heavier bar or more reps. */
export function isEstimateOnly(kinds: readonly RecordKind[]): boolean {
  return kinds.length > 0 && kinds.every((kind) => kind === 'e1rm')
}

/** One exercise's line on the record board. */
export interface BoardRecord {
  exerciseTypeId: string
  /** What the exercise is ranked by: its heaviest set, or its most reps for a bodyweight exercise — what its chart plots. */
  best: DatedRecord
  e1rm: (DatedRecord & { value: number }) | null
  /** The latest day either figure was set, which is what the board is ordered by. */
  latest: string
}

/** Every exercise that has sets, most recently improved first. */
export function recordBoard(sets: WorkoutSet[], workoutsById: Map<string, Workout>): BoardRecord[] {
  const byExercise = new Map<string, WorkoutSet[]>()
  for (const workoutSet of sets) {
    const group = byExercise.get(workoutSet.exerciseTypeId)
    if (group) group.push(workoutSet)
    else byExercise.set(workoutSet.exerciseTypeId, [workoutSet])
  }

  const board: BoardRecord[] = []
  for (const [exerciseTypeId, exerciseSets] of byExercise) {
    const records = exerciseRecords(exerciseSets, workoutsById)
    const isBodyweight = isBodyweightExercise(exerciseTypeId)
    const best = isBodyweight ? records.mostReps : records.heaviest
    if (!best) continue

    const e1rm = isBodyweight ? null : records.e1rm
    const latest = e1rm && e1rm.date > best.date ? e1rm.date : best.date
    board.push({ exerciseTypeId, best, e1rm, latest })
  }

  return board.sort((a, b) => b.latest.localeCompare(a.latest) || a.exerciseTypeId.localeCompare(b.exerciseTypeId))
}
