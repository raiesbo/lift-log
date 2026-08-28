/*
 * Shared parts for the exercise drawings. Canvas is `viewBox="0 0 64 64"`; the <svg> root and
 * stroke settings live on `ExerciseImage`, so an art entry returns only the inner elements.
 * Never put a color here — line work inherits `currentColor`, `<Highlight>` picks up the accent,
 * and `<Rig>` mutes equipment so the figure reads first at 32px.
 */
import type { ReactNode } from 'react'

export const FLOOR = 58

export type ExerciseArt = () => ReactNode

interface PathProps {
  d: string
}

export function Body({ d }: PathProps) {
  return <path d={d} />
}

export function Highlight({ d }: PathProps) {
  return <path className="exercise-art-highlight" d={d} />
}

export function Ghost({ d }: PathProps) {
  return <path className="exercise-art-ghost" d={d} />
}

export function Head({ cx, cy, r = 4 }: { cx: number; cy: number; r?: number }) {
  return <circle className="exercise-art-head" cx={cx} cy={cy} r={r} />
}

export function Rig({ children }: { children: ReactNode }) {
  return <g className="exercise-art-rig">{children}</g>
}

export function Floor({ x1 = 4, x2 = 60 }: { x1?: number; x2?: number } = {}) {
  return <Rig><path d={`M${x1} ${FLOOR}H${x2}`} /></Rig>
}

export function Barbell({ x, y, half = 14, plate = 5 }: { x: number; y: number; half?: number; plate?: number }) {
  return (
    <>
      <path d={`M${x - half} ${y}H${x + half}`} />
      <path d={`M${x - half} ${y - plate}V${y + plate}`} />
      <path d={`M${x + half} ${y - plate}V${y + plate}`} />
    </>
  )
}

export function Dumbbell({ x, y, angle = 0, half = 5, plate = 3.5 }: { x: number; y: number; angle?: number; half?: number; plate?: number }) {
  return (
    <g transform={`rotate(${angle} ${x} ${y})`}>
      <path d={`M${x - half} ${y}H${x + half}`} />
      <path d={`M${x - half} ${y - plate}V${y + plate}`} />
      <path d={`M${x + half} ${y - plate}V${y + plate}`} />
    </g>
  )
}

export function Kettlebell({ x, y, r = 4 }: { x: number; y: number; r?: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} />
      <path d={`M${x - r * 0.7} ${y - r * 0.7}Q${x} ${y - r * 2.4} ${x + r * 0.7} ${y - r * 0.7}`} />
    </>
  )
}

export function FlatBench({ x, y, w = 30 }: { x: number; y: number; w?: number }) {
  return (
    <Rig>
      <path d={`M${x} ${y}H${x + w}`} />
      <path d={`M${x + 3} ${y}V${FLOOR}`} />
      <path d={`M${x + w - 3} ${y}V${FLOOR}`} />
    </Rig>
  )
}

export function InclineBench({ x, y, angle = 45, seat = 14, back = 22 }: { x: number; y: number; angle?: number; seat?: number; back?: number }) {
  // `angle` is the rake from vertical: 0 stands the backrest up, 90 lays it flat.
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

export function Frame({ x1, x2, top = 6, bottom = FLOOR }: { x1: number; x2: number; top?: number; bottom?: number }) {
  return (
    <Rig>
      <path d={`M${x1} ${top}V${bottom}`} />
      <path d={`M${x2} ${top}V${bottom}`} />
    </Rig>
  )
}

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

export function Pulley({ x, y, r = 2.5 }: { x: number; y: number; r?: number }) {
  return (
    <Rig>
      <circle cx={x} cy={y} r={r} />
    </Rig>
  )
}

export function PullUpBar({ y = 8, x1 = 14, x2 = 50 }: { y?: number; x1?: number; x2?: number } = {}) {
  return (
    <Rig>
      <path d={`M${x1} ${y}H${x2}`} />
      <path d={`M${x1 + 2} ${y}V${y - 3}`} />
      <path d={`M${x2 - 2} ${y}V${y - 3}`} />
    </Rig>
  )
}

export function DipBars({ y = 30 }: { y?: number } = {}) {
  return (
    <Rig>
      <path d={`M12 ${y}H52`} />
      <path d={`M16 ${y}V${FLOOR}`} />
      <path d={`M48 ${y}V${FLOOR}`} />
    </Rig>
  )
}
