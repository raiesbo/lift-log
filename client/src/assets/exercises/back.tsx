import {
  Barbell,
  Body,
  Dumbbell,
  FlatBench,
  Floor,
  Frame,
  Ghost,
  Head,
  Highlight,
  InclineBench,
  Pulley,
  PullUpBar,
  Rig,
  Stack,
  type ExerciseArt,
} from './primitives'

/*
 * Back. Four row variants plus two pulldowns, so the separators are: what the torso is doing
 * (hinged over vs. seated upright vs. hanging), and where the resistance comes from (floor, high
 * pulley, low pulley, chest pad).
 */

export const BACK_ART: Record<string, ExerciseArt> = {
  'deadlift': () => (
    <>
      <Floor />
      <Head cx={24} cy={16} r={4} />
      <Body d="M25 21L35 30" />
      <Body d="M35 30L36 43L34 56" />
      <Body d="M27 23V40" />
      <Barbell x={27} y={43} half={16} plate={5} />
      <Ghost d="M27 23L27 30" />
      <Highlight d="M26 22L34 29" />
    </>
  ),

  'barbell-row': () => (
    <>
      <Floor />
      <Head cx={20} cy={22} r={4} />
      <Body d="M22 26L37 31" />
      <Body d="M37 31L38 44L36 56" />
      <Body d="M24 27L24 36" />
      <Barbell x={24} y={38} half={15} plate={5} />
      <Ghost d="M12 47H36" />
      <Highlight d="M23 27L35 31" />
    </>
  ),

  // Rails at full contrast: they are the one thing separating this from a barbell row.
  'smith-machine-row': () => (
    <>
      <Floor />
      <Body d="M10 8V56" />
      <Body d="M40 8V56" />
      <Head cx={20} cy={22} r={4} />
      <Body d="M22 26L37 31" />
      <Body d="M37 31L38 44L36 56" />
      <Body d="M25 27L25 36" />
      <Barbell x={25} y={38} half={15} plate={4} />
      <Highlight d="M23 27L35 31" />
    </>
  ),

  'pull-up': () => (
    <>
      <PullUpBar y={10} x1={16} x2={48} />
      <Head cx={32} cy={20} r={4} />
      <Body d="M26 10L30 24" />
      <Body d="M38 10L34 24" />
      <Body d="M32 24V40" />
      <Body d="M32 40L27 48L32 52" />
      <Ghost d="M32 34V50" />
      <Highlight d="M28 26L30 36" />
      <Highlight d="M36 26L34 36" />
    </>
  ),

  // The knee platform is the difference from a pull-up, so it gets the space.
  'assisted-pull-up': () => (
    <>
      <PullUpBar y={10} x1={16} x2={48} />
      <Rig>
        <Body d="M20 44H36" />
        <Body d="M23 44V56" />
        <Body d="M16 12V44" />
      </Rig>
      <Head cx={32} cy={20} r={4} />
      <Body d="M26 10L30 24" />
      <Body d="M38 10L34 24" />
      <Body d="M32 24V38" />
      <Body d="M32 38L28 44H36" />
      <Highlight d="M28 26L30 34" />
    </>
  ),

  'lat-pulldown': () => (
    <>
      <Floor />
      <Stack x={50} y={16} h={32} />
      <Rig>
        <Body d="M46 10V48" />
        <Body d="M46 10H26" />
        <Body d="M18 40H34" />
        <Body d="M20 40V56" />
        <Body d="M30 34H40" />
        <Body d="M26 10V14" />
      </Rig>
      <Head cx={26} cy={20} r={4} />
      <Body d="M26 24V38" />
      <Body d="M26 38L36 40L38 52" />
      <Body d="M27 25L24 16" />
      <Barbell x={24} y={14} half={12} plate={3} />
      <Ghost d="M12 9H36" />
      <Highlight d="M23 26L25 35" />
    </>
  ),

  'straight-arm-pulldown': () => (
    <>
      <Floor />
      <Frame x1={46} x2={46} top={8} />
      <Pulley x={46} y={10} />
      <Head cx={24} cy={16} r={4} />
      <Body d="M24 20V34" />
      <Body d="M24 34L22 46L21 56" />
      <Body d="M24 34L28 46L29 56" />
      <Body d="M25 22L36 30" />
      <Rig>
        <Body d="M46 10L37 30" />
      </Rig>
      <Body d="M34 28H40" />
      <Ghost d="M25 22L34 14" />
      <Highlight d="M21 23V32" />
    </>
  ),

  'seated-cable-row': () => (
    <>
      <Floor />
      <Stack x={50} y={26} h={24} />
      <Rig>
        <Body d="M12 40H28" />
        <Body d="M14 40V56" />
        <Body d="M44 42V54" />
        <Body d="M46 46H50" />
        <Body d="M28 46L46 46" />
      </Rig>
      <Head cx={18} cy={20} r={4} />
      <Body d="M18 24V38" />
      <Body d="M18 38L32 42L42 46" />
      <Body d="M19 26L27 30" />
      <Body d="M27 27V33" />
      <Ghost d="M19 26L34 32" />
      <Highlight d="M15 25V34" />
    </>
  ),

  't-bar-row': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M54 50V56" />
      </Rig>
      <Head cx={16} cy={22} r={4} />
      <Body d="M18 26L32 31" />
      <Body d="M32 31L34 44L32 56" />
      <Body d="M21 28L24 34" />
      <Body d="M54 52L24 34" />
      <Body d="M36 38L40 46" />
      <Body d="M40 40L44 48" />
      <Ghost d="M54 54L24 42" />
      <Highlight d="M19 27L31 31" />
    </>
  ),

  'chest-supported-row': () => (
    <>
      <InclineBench x={38} y={44} angle={55} seat={10} back={26} />
      <Head cx={16} cy={20} r={4} />
      <Body d="M35 40L19 24" />
      <Body d="M35 40L43 46L45 56" />
      <Body d="M23 29L28 36" />
      <Dumbbell x={30} y={38} angle={45} />
      <Ghost d="M23 29L31 44" />
      <Highlight d="M22 26L31 35" />
    </>
  ),

  'machine-pullover': () => (
    <>
      <Floor />
      <Stack x={50} y={24} h={26} />
      <Rig>
        <Body d="M44 12V50" />
        <Body d="M44 16H28" />
        <Body d="M16 40H32" />
        <Body d="M18 40V56" />
        <Body d="M44 26H50" />
      </Rig>
      <Head cx={22} cy={20} r={4} />
      <Body d="M22 24V38" />
      <Body d="M22 38L32 42L34 56" />
      <Body d="M23 26L28 16" />
      <Ghost d="M23 26L33 30" />
      <Highlight d="M19 25V33" />
    </>
  ),

  'single-arm-dumbbell-row': () => (
    <>
      <FlatBench x={10} y={40} w={26} />
      <Head cx={44} cy={24} r={4} />
      <Body d="M40 27L22 34" />
      <Body d="M22 34L18 40" />
      <Body d="M40 29L42 38" />
      <Body d="M40 29L44 44L42 56" />
      <Dumbbell x={43} y={41} angle={90} />
      <Ghost d="M40 29L44 46" />
      <Highlight d="M39 28L26 33" />
    </>
  ),

  'face-pull': () => (
    <>
      <Floor />
      <Frame x1={48} x2={48} top={10} />
      <Pulley x={48} y={12} />
      <Head cx={24} cy={16} r={4} />
      <Body d="M24 20V34" />
      <Body d="M24 34L21 46L20 56" />
      <Body d="M24 34L29 46L30 56" />
      <Body d="M25 21L32 14" />
      <Body d="M25 21L32 20" />
      <Rig>
        <Body d="M48 12L32 16" />
      </Rig>
      <Ghost d="M25 21L40 15" />
      <Highlight d="M22 21H28" />
    </>
  ),
}
