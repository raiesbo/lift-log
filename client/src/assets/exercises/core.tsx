import {
  Body,
  Floor,
  Ghost,
  Head,
  Highlight,
  Pulley,
  PullUpBar,
  Rig,
  Stack,
  type ExerciseArt,
} from './primitives'

/*
 * Core. Nearly all of these are "person on the floor bent in the middle", so the separators are
 * how far the torso travels (crunch vs. sit-up), which end moves (legs raise vs. torso crunch),
 * and what's supporting the body (floor, bar, backrest pads, kneeling at a pulley).
 */

export const CORE_ART: Record<string, ExerciseArt> = {
  'plank': () => (
    <>
      <Floor />
      <Head cx={13} cy={32} r={4} />
      <Body d="M17 35L33 41L49 50" />
      <Body d="M17 35L15 48" />
      <Body d="M15 48H24" />
      <Body d="M49 50L50 56" />
      <Highlight d="M26 39L36 43" />
    </>
  ),

  // Shoulders barely leave the floor; the sit-up next to it comes all the way up.
  'crunch': () => (
    <>
      <Floor />
      <Head cx={16} cy={40} r={4} />
      <Body d="M20 43L34 47" />
      <Body d="M34 47L42 38L46 50" />
      <Body d="M20 43L24 38" />
      <Ghost d="M18 48L34 49" />
      <Highlight d="M24 44L32 46" />
    </>
  ),

  'sit-up': () => (
    <>
      <Floor />
      <Head cx={22} cy={26} r={4} />
      <Body d="M24 30L34 46" />
      <Body d="M34 46L42 38L46 50" />
      <Body d="M24 31L34 40" />
      <Ghost d="M14 50H34" />
      <Ghost d="M14 46L18 50" />
      <Highlight d="M27 35L32 43" />
    </>
  ),

  'ab-crunch-machine': () => (
    <>
      <Floor />
      <Stack x={50} y={24} h={26} />
      <Rig>
        <Body d="M16 14V42" />
        <Body d="M16 42H30" />
        <Body d="M18 42V56" />
        <Body d="M44 12V44" />
        <Body d="M44 20H50" />
        <Body d="M26 20H42" />
      </Rig>
      <Head cx={22} cy={22} r={4} />
      <Body d="M23 26L26 38" />
      <Body d="M26 38L36 42L38 56" />
      <Body d="M24 26L32 22" />
      <Ghost d="M21 24L20 38" />
      <Highlight d="M23 29L26 37" />
    </>
  ),

  'hanging-leg-raise': () => (
    <>
      <PullUpBar y={10} x1={16} x2={48} />
      <Head cx={32} cy={20} r={4} />
      <Body d="M30 10L31 24" />
      <Body d="M34 10L33 24" />
      <Body d="M32 24V38" />
      <Body d="M32 38L46 34" />
      <Ghost d="M32 38L33 54" />
      <Highlight d="M31 30L33 37" />
    </>
  ),

  // Forearms on the pads, back against the upright — that rig is the whole difference from
  // a hanging leg raise.
  'captains-chair-leg-raise': () => (
    <>
      <Rig>
        <Body d="M18 8V52" />
        <Body d="M12 52H26" />
        <Body d="M18 26H32" />
        <Body d="M18 16H26" />
      </Rig>
      <Head cx={24} cy={18} r={4} />
      <Body d="M24 22V36" />
      <Body d="M25 24L31 26" />
      <Body d="M24 36L34 30L44 34" />
      <Ghost d="M24 36L26 52" />
      <Highlight d="M23 28L25 35" />
    </>
  ),

  'russian-twist': () => (
    <>
      <Floor />
      <Head cx={20} cy={26} r={4} />
      <Body d="M22 30L32 44" />
      <Body d="M32 44L42 36L48 44" />
      <Body d="M23 32L34 28" />
      <Body d="M23 32L30 36" />
      <circle cx={36} cy={27} r={3} />
      <Ghost d="M23 32L32 24" />
      <Highlight d="M25 34L31 42" />
    </>
  ),

  'torso-rotation': () => (
    <>
      <Floor />
      <Stack x={50} y={26} h={24} />
      <Rig>
        <Body d="M14 16V42" />
        <Body d="M14 42H28" />
        <Body d="M16 42V56" />
        <Body d="M44 18V44" />
        <Body d="M44 30H50" />
        <Body d="M28 24L44 22" />
      </Rig>
      <Head cx={20} cy={20} r={4} />
      <Body d="M20 24V38" />
      <Body d="M20 38L30 42L32 56" />
      <Body d="M21 26L30 24" />
      <Ghost d="M21 26L28 32" />
      <Highlight d="M18 28L21 36" />
    </>
  ),

  'cable-crunch': () => (
    <>
      <Floor />
      <Stack x={50} y={14} h={24} />
      <Rig>
        <Body d="M46 8V46" />
        <Body d="M46 8H50" />
        <Body d="M46 8L30 20" />
      </Rig>
      <Pulley x={46} y={10} />
      <Head cx={22} cy={26} r={4} />
      <Body d="M24 30L28 42" />
      <Body d="M28 42L20 50H32" />
      <Body d="M24 29L30 22" />
      <Ghost d="M24 24L26 40" />
      <Highlight d="M25 32L28 41" />
    </>
  ),

  'ab-wheel-rollout': () => (
    <>
      <Floor />
      <Head cx={18} cy={32} r={4} />
      <Body d="M21 35L27 44" />
      <Body d="M27 44L22 52H32" />
      <Body d="M22 35L40 48" />
      <circle cx={44} cy={50} r={5} />
      <Body d="M44 45V55" />
      <Ghost d="M22 35L30 50" />
      <Highlight d="M22 37L26 43" />
    </>
  ),

  'mountain-climber': () => (
    <>
      <Floor />
      <Head cx={13} cy={32} r={4} />
      <Body d="M17 35L33 42L49 51" />
      <Body d="M17 35L17 56" />
      <Body d="M33 42L26 50L30 56" />
      <Ghost d="M33 42L44 52" />
      <Highlight d="M26 39L34 43" />
    </>
  ),
}
