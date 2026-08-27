/*
 * Shared drawing parts for the exercise art.
 *
 * Conventions — every drawing follows these, so the 81 of them read as one set:
 *
 * - Canvas is `viewBox="0 0 64 64"`. The `<svg>` root, stroke width and line caps live on the
 *   wrapper (`ExerciseImage`), not here — an art entry returns only the inner elements.
 * - **No colors in this directory.** Line art inherits `currentColor` from the wrapper; the worked
 *   muscle uses `<Highlight>`, which picks up `--accent` from `ExerciseImage.css`. That keeps the
 *   design-system rule (tokens only, no literal colors) intact for the art too.
 * - The floor is `FLOOR` (y=58). Figures face **right**, except bilateral frontal movements
 *   (cable crossover, pec deck, lateral/front raises, shrugs) which are drawn front-on — in side
 *   view those collapse to a single line and become indistinguishable from each other.
 * - Each drawing shows the position that *distinguishes* the movement from its siblings — the whole
 *   point of the feature is telling a lying leg curl from a seated one, so a generic "person
 *   lifting" is a bug, not a shortcut.
 * - `<Ghost>` draws the other end of the movement at reduced opacity. Prefer it over motion arrows:
 *   arrowheads need `<marker>` defs, and duplicate marker ids across many inline SVGs on one page
 *   (the contact sheet, the routine editor) collide.
 */

import type { ReactNode } from 'react'

export const FLOOR = 58

/**
 * One drawing: the inner elements of an `<svg>`, not the `<svg>` itself. Declared here rather than
 * in `index.ts` so the per-muscle modules can import it without a cycle through the barrel.
 */
export type ExerciseArt = () => ReactNode

interface PathProps {
  d: string
}

/** A body segment, bar, cable or frame member — anything drawn in the base line color. */
export function Body({ d }: PathProps) {
  return <path d={d} />
}

/** The muscle the movement is actually training. One per drawing; drawn over the body segment. */
export function Highlight({ d }: PathProps) {
  return <path className="exercise-art-highlight" d={d} />
}

/** The start (or end) position of the movement, so the drawing reads as a motion, not a pose. */
export function Ghost({ d }: PathProps) {
  return <path className="exercise-art-ghost" d={d} />
}

export function Head({ cx, cy, r = 4 }: { cx: number; cy: number; r?: number }) {
  return <circle className="exercise-art-head" cx={cx} cy={cy} r={r} />
}

/**
 * Benches, frames, stacks — the furniture. Drawn a step back from full contrast so the *person*
 * reads first at 32px. Without this the figure and the apparatus are the same weight and the whole
 * drawing collapses into a tangle of equal lines, which is exactly how the first pass failed.
 *
 * The load (barbell, dumbbell, kettlebell) deliberately stays at full contrast: which implement
 * you're holding is one of the things the drawing exists to tell you.
 */
export function Rig({ children }: { children: ReactNode }) {
  return <g className="exercise-art-rig">{children}</g>
}

export function Floor({ x1 = 4, x2 = 60 }: { x1?: number; x2?: number } = {}) {
  return <Rig><path d={`M${x1} ${FLOOR}H${x2}`} /></Rig>
}

/** Straight bar with a plate at each end. `half` is half the bar's length. */
export function Barbell({ x, y, half = 14, plate = 5 }: { x: number; y: number; half?: number; plate?: number }) {
  return (
    <>
      <path d={`M${x - half} ${y}H${x + half}`} />
      <path d={`M${x - half} ${y - plate}V${y + plate}`} />
      <path d={`M${x + half} ${y - plate}V${y + plate}`} />
    </>
  )
}

/** Short bar with a block at each end. `angle` rotates it about (x, y) — 90 is vertical. */
export function Dumbbell({ x, y, angle = 0, half = 5, plate = 3.5 }: { x: number; y: number; angle?: number; half?: number; plate?: number }) {
  return (
    <g transform={`rotate(${angle} ${x} ${y})`}>
      <path d={`M${x - half} ${y}H${x + half}`} />
      <path d={`M${x - half} ${y - plate}V${y + plate}`} />
      <path d={`M${x + half} ${y - plate}V${y + plate}`} />
    </g>
  )
}

/** Bell with a looped handle. (x, y) is the center of the bell. */
export function Kettlebell({ x, y, r = 4 }: { x: number; y: number; r?: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} />
      <path d={`M${x - r * 0.7} ${y - r * 0.7}Q${x} ${y - r * 2.4} ${x + r * 0.7} ${y - r * 0.7}`} />
    </>
  )
}

/** Flat pad on two legs. (x, y) is the left end of the pad. */
export function FlatBench({ x, y, w = 30 }: { x: number; y: number; w?: number }) {
  return (
    <Rig>
      <path d={`M${x} ${y}H${x + w}`} />
      <path d={`M${x + 3} ${y}V${FLOOR}`} />
      <path d={`M${x + w - 3} ${y}V${FLOOR}`} />
    </Rig>
  )
}

/**
 * Seat plus a backrest raked back by `angle` degrees from vertical — 90 is flat, 0 is upright.
 * (x, y) is the hip point where seat and backrest meet.
 */
export function InclineBench({ x, y, angle = 45, seat = 14, back = 22 }: { x: number; y: number; angle?: number; seat?: number; back?: number }) {
  // `angle` is the rake from vertical, so the backrest direction is (-sin, -cos): 0 stands the
  // backrest straight up, 90 lays it flat. The bench faces right, so it rakes back to the left.
  const radians = (angle * Math.PI) / 180
  const backX = x - Math.sin(radians) * back
  const backY = y - Math.cos(radians) * back
  return (
    <Rig>
      <path d={`M${x} ${y}H${x + seat}`} />
      <path d={`M${x} ${y}L${backX.toFixed(1)} ${backY.toFixed(1)}`} />
      <path d={`M${x + seat - 3} ${y}V${FLOOR}`} />
      <path d={`M${x + 2} ${y}V${FLOOR}`} />
    </Rig>
  )
}

/** Vertical machine uprights. */
export function Frame({ x1, x2, top = 6, bottom = FLOOR }: { x1: number; x2: number; top?: number; bottom?: number }) {
  return (
    <Rig>
      <path d={`M${x1} ${top}V${bottom}`} />
      <path d={`M${x2} ${top}V${bottom}`} />
    </Rig>
  )
}

/** Selectorized weight stack — the visual shorthand for "machine" or "cable". */
export function Stack({ x, y = 26, w = 9, h = 24 }: { x: number; y?: number; w?: number; h?: number }) {
  const rows = [0.25, 0.5, 0.75]
  return (
    <Rig>
      <rect x={x} y={y} width={w} height={h} rx="1.5" />
      {rows.map((fraction) => (
        <path key={fraction} d={`M${x} ${y + h * fraction}H${x + w}`} />
      ))}
    </Rig>
  )
}

/** Pulley wheel, for cable machines. */
export function Pulley({ x, y, r = 2.5 }: { x: number; y: number; r?: number }) {
  return (
    <Rig>
      <circle cx={x} cy={y} r={r} />
    </Rig>
  )
}

/** Overhead bar to hang from. */
export function PullUpBar({ y = 8, x1 = 14, x2 = 50 }: { y?: number; x1?: number; x2?: number } = {}) {
  return (
    <Rig>
      <path d={`M${x1} ${y}H${x2}`} />
      <path d={`M${x1 + 2} ${y}V${y - 3}`} />
      <path d={`M${x2 - 2} ${y}V${y - 3}`} />
    </Rig>
  )
}

/** Parallel bars for dips. */
export function DipBars({ y = 30 }: { y?: number } = {}) {
  return (
    <Rig>
      <path d={`M12 ${y}H52`} />
      <path d={`M16 ${y}V${FLOOR}`} />
      <path d={`M48 ${y}V${FLOOR}`} />
    </Rig>
  )
}
