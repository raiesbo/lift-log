import type { Workout, WorkoutSet } from '../types/workout'
import { loadModelOf } from './exerciseCatalog'
import { groupBy } from './groupBy'

/**
 * Past this the Epley estimate stops describing strength and starts describing endurance, so a set
 * of 20 is left out of the estimate rather than allowed to claim a max nobody could lift once.
 */
export const E1RM_MAX_REPS = 12

/** The rep counts a rep max is kept for, as the lifting apps' best-performance tables do. */
export const REP_MAX_REPS = 12

/** Epley. A single is its own max; a set past `E1RM_MAX_REPS` has no estimate. */
export function estimatedOneRepMax(weight: number, reps: number): number | null {
  if (reps < 1 || reps > E1RM_MAX_REPS || weight <= 0) return null
  if (reps === 1) return weight
  return weight * (1 + reps / 30)
}

/**
 * What a set can beat, which depends on the exercise's load model. A loaded exercise is measured
 * by the load on the bar and by the estimate, which is what credits 100×5 over a previous 100×3.
 * A bodyweight exercise is measured in reps and in added load. On an assisted machine `'weight'`
 * means *less* assistance, since the logged figure is the help, not the load. `'repMax'` is the
 * heaviest weight yet for a set's rep count, on a loaded exercise.
 */
export type RecordKind = 'weight' | 'e1rm' | 'reps' | 'repMax'

/** The best figures an exercise has reached, each independently — the heaviest set need not be the best estimate. */
export interface PersonalBest {
  weight: number
  e1rm: number
  reps: number
  /** Most reps at `weight`, the heaviest load. Reps at a lighter load are not comparable, so they reset here. */
  repsAtHeaviest: number
  /** The lightest set: the least help, on an assisted machine. */
  lightest: number
  /** Most reps at `lightest`. Reps done with more help are not comparable, so they reset here. */
  repsAtLightest: number
  /** Most reps in a set with no weight logged, which the estimate cannot see. 0 when there is none. */
  unloadedReps: number
  /**
   * `repMaxes[r - 1]` is the heaviest weight lifted for r reps *or more*, up to `REP_MAX_REPS`: 100×6
   * is also a 100 kg 5-rep max, or 95×5 the week after would read as a record. Missing until a
   * loaded set reaches r reps.
   */
  repMaxes: readonly number[]
}

type SetFigures = Pick<WorkoutSet, 'exerciseTypeId' | 'weight' | 'reps'>

function repsAtHeaviest(best: PersonalBest | null, workoutSet: SetFigures): number {
  if (!best || workoutSet.weight > best.weight) return workoutSet.reps
  if (workoutSet.weight === best.weight) return Math.max(best.repsAtHeaviest, workoutSet.reps)
  return best.repsAtHeaviest
}

function repsAtLightest(best: PersonalBest | null, workoutSet: SetFigures): number {
  if (!best || workoutSet.weight < best.lightest) return workoutSet.reps
  if (workoutSet.weight === best.lightest) return Math.max(best.repsAtLightest, workoutSet.reps)
  return best.repsAtLightest
}

function repMaxes(best: PersonalBest | null, workoutSet: SetFigures): readonly number[] {
  const held = best?.repMaxes ?? []
  if (workoutSet.weight <= 0) return held
  const maxes = [...held]
  for (let reps = 1; reps <= Math.min(workoutSet.reps, REP_MAX_REPS); reps++) {
    maxes[reps - 1] = Math.max(maxes[reps - 1] ?? 0, workoutSet.weight)
  }
  return maxes
}

function withSet(best: PersonalBest | null, workoutSet: SetFigures): PersonalBest {
  return {
    weight: Math.max(best?.weight ?? 0, workoutSet.weight),
    e1rm: Math.max(best?.e1rm ?? 0, estimatedOneRepMax(workoutSet.weight, workoutSet.reps) ?? 0),
    reps: Math.max(best?.reps ?? 0, workoutSet.reps),
    repsAtHeaviest: repsAtHeaviest(best, workoutSet),
    lightest: Math.min(best?.lightest ?? Infinity, workoutSet.weight),
    repsAtLightest: repsAtLightest(best, workoutSet),
    unloadedReps: workoutSet.weight === 0 ? Math.max(best?.unloadedReps ?? 0, workoutSet.reps) : (best?.unloadedReps ?? 0),
    repMaxes: repMaxes(best, workoutSet),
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

/** A rep count first reached today is a baseline, like the first day of all, so only `prior` can arm it. */
function beatsRepMax(workoutSet: SetFigures, best: PersonalBest, prior: PersonalBest | null): boolean {
  const { weight, reps } = workoutSet
  if (weight <= 0 || reps > REP_MAX_REPS || prior?.repMaxes[reps - 1] === undefined) return false
  return weight > (best.repMaxes[reps - 1] ?? 0)
}

/**
 * Strictly beating, so repeating last week's best is not a record. `best` folds in the sets before
 * this one that day; `prior` is earlier days alone, which is what decides whether a kind of set has
 * a baseline yet.
 */
export function recordKinds(
  workoutSet: SetFigures,
  best: PersonalBest | null,
  prior: PersonalBest | null = best,
): RecordKind[] {
  if (!best) return []
  const kinds: RecordKind[] = []
  const unloadedRepsRecord =
    workoutSet.weight === 0 && (prior?.unloadedReps ?? 0) > 0 && workoutSet.reps > best.unloadedReps

  switch (loadModelOf(workoutSet.exerciseTypeId)) {
    case 'bodyweight':
      // Reps compare at the heaviest added load, or with none added: 20 unloaded must not hide 10
      // with a plate, and a plate once must not stop unloaded reps from counting.
      if (workoutSet.weight > best.weight) kinds.push('weight')
      else if ((workoutSet.weight === best.weight && workoutSet.reps > best.repsAtHeaviest) || unloadedRepsRecord) {
        kinds.push('reps')
      }
      return kinds

    case 'assisted':
      // Reps only compare at the same help: 12 on the heaviest counterweight must neither beat
      // nor hide 8 on the lightest.
      if (workoutSet.weight < best.lightest) kinds.push('weight')
      else if (workoutSet.weight === best.lightest && workoutSet.reps > best.repsAtLightest) kinds.push('reps')
      return kinds

    case 'external': {
      if (workoutSet.weight > best.weight) kinds.push('weight')
      const e1rm = estimatedOneRepMax(workoutSet.weight, workoutSet.reps)
      if (e1rm !== null && e1rm > best.e1rm + TIE_TOLERANCE) kinds.push('e1rm')
      // A pull-up or an ab-wheel rollout with nothing added is logged at 0, which no estimate
      // reads. Against earlier unloaded sets, more reps is the record. The first unloaded day is
      // a baseline, like the first day of all.
      if (unloadedRepsRecord) kinds.push('reps')
      // Only on a set nothing stronger credits: a heavier bar beats every rep max at or below its
      // reps, so tagging both says the same thing twice.
      if (kinds.length === 0 && beatsRepMax(workoutSet, best, prior)) kinds.push('repMax')
      return kinds
    }
  }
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
    const kinds = recordKinds(workoutSet, best, prior)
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
  /** The least weight logged, most reps breaking a tie: an assisted machine's best. */
  lightest: DatedRecord | null
}

export function exerciseRecords(sets: WorkoutSet[], workoutsById: Map<string, Workout>): ExerciseRecords {
  const records: ExerciseRecords = { heaviest: null, e1rm: null, mostReps: null, lightest: null }

  const dated = sets
    .map((workoutSet) => ({ workoutSet, date: workoutsById.get(workoutSet.workoutId)?.date }))
    .filter((entry): entry is { workoutSet: WorkoutSet; date: string } => !!entry.date)
    .sort((a, b) => a.date.localeCompare(b.date) || a.workoutSet.createdAt - b.workoutSet.createdAt)

  for (const { workoutSet, date } of dated) {
    const entry = { date, weight: workoutSet.weight, reps: workoutSet.reps }
    const { heaviest, e1rm, mostReps, lightest } = records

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

    if (
      !lightest ||
      workoutSet.weight < lightest.weight ||
      (workoutSet.weight === lightest.weight && workoutSet.reps > lightest.reps)
    ) {
      records.lightest = entry
    }
  }

  return records
}

/** A mark that exists only because of the estimate — 100×5 after 100×3 — rather than a heavier bar or more reps. */
export function isEstimateOnly(kinds: readonly RecordKind[]): boolean {
  return kinds.length > 0 && kinds.every((kind) => kind === 'e1rm')
}

/** A mark for the heaviest weight at the set's rep count alone — 85×8 under a 100×3 best and an 80×8 one. */
export function isRepMaxOnly(kinds: readonly RecordKind[]): boolean {
  return kinds.length > 0 && kinds.every((kind) => kind === 'repMax')
}

/**
 * The weight a loaded set of `reps` has to beat to be a rep max, armed the way `recordKinds` arms
 * it. `null` when there is no such bar, or when it is the heaviest weight itself, which beating
 * would make a weight record instead.
 */
export function repMaxToBeat(best: PersonalBest, prior: PersonalBest | null, reps: number): number | null {
  if (!Number.isInteger(reps) || reps < 1 || reps > REP_MAX_REPS || prior?.repMaxes[reps - 1] === undefined) return null
  const bar = best.repMaxes[reps - 1]
  return bar !== undefined && bar < best.weight ? bar : null
}

/** The one rep count a group's rep-max marks share, or `null` when they span several or there are none. */
export function sharedRepMaxReps(
  sets: readonly Pick<WorkoutSet, 'id' | 'reps'>[],
  marks: ReadonlyMap<string, readonly RecordKind[]>,
): number | null {
  const counts = new Set(sets.filter((entry) => isRepMaxOnly(marks.get(entry.id) ?? [])).map((entry) => entry.reps))
  return counts.size === 1 ? [...counts][0] : null
}

/** One exercise's line on the record board. */
export interface BoardRecord {
  exerciseTypeId: string
  /**
   * The exercise's best set: the heaviest, the most reps for a bodyweight exercise, or the least
   * assistance on an assisted machine.
   */
  best: DatedRecord
  e1rm: (DatedRecord & { value: number }) | null
  /** The latest day either figure was set, which is what the board is ordered by. */
  latest: string
}

/** Every exercise that has sets, most recently improved first. */
export function recordBoard(sets: WorkoutSet[], workoutsById: Map<string, Workout>): BoardRecord[] {
  const board: BoardRecord[] = []
  for (const [exerciseTypeId, exerciseSets] of groupBy(sets, (workoutSet) => workoutSet.exerciseTypeId)) {
    const records = exerciseRecords(exerciseSets, workoutsById)
    const model = loadModelOf(exerciseTypeId)
    const best = model === 'bodyweight' ? records.mostReps : model === 'assisted' ? records.lightest : records.heaviest
    if (!best) continue

    const e1rm = model === 'external' ? records.e1rm : null
    const latest = e1rm && e1rm.date > best.date ? e1rm.date : best.date
    board.push({ exerciseTypeId, best, e1rm, latest })
  }

  return board.sort((a, b) => b.latest.localeCompare(a.latest) || a.exerciseTypeId.localeCompare(b.exerciseTypeId))
}
