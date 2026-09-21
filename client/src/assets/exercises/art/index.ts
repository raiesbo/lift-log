/*
 * The illustrated tier: one standalone `.svg` per exercise, imported as source (`?raw`) and
 * inlined into the DOM by `ExerciseImage` rather than pointed at with `<img src>`. Inlining is
 * what makes `currentColor` and `var(--signal-line)` resolve — an `<img>` is an isolated document
 * that would only see the OS `prefers-color-scheme`, and `themeStore` lets the pinned theme
 * disagree with the OS. It also keeps the art inside the JS bundle, which is the only thing
 * workbox precaches (see the note in `../index.ts`).
 *
 * Every catalog id has one. An id that does not — only a restored backup can carry one — falls
 * through to the silhouette in `../fallback`, which is why `getExerciseArt` still exists.
 */
import abCrunchMachine from './ab-crunch-machine.svg?raw'
import abWheelRollout from './ab-wheel-rollout.svg?raw'
import arnoldPress from './arnold-press.svg?raw'
import assistedDip from './assisted-dip.svg?raw'
import assistedPullUp from './assisted-pull-up.svg?raw'
import backExtension from './back-extension.svg?raw'
import bandHamstringCurl from './band-hamstring-curl.svg?raw'
import barbellCurl from './barbell-curl.svg?raw'
import barbellRow from './barbell-row.svg?raw'
import benchPress from './bench-press.svg?raw'
import boxJump from './box-jump.svg?raw'
import bulgarianSplitSquat from './bulgarian-split-squat.svg?raw'
import burpee from './burpee.svg?raw'
import cableCrossover from './cable-crossover.svg?raw'
import cableCrunch from './cable-crunch.svg?raw'
import cableCurl from './cable-curl.svg?raw'
import cableLateralRaise from './cable-lateral-raise.svg?raw'
import cablePullThrough from './cable-pull-through.svg?raw'
import calfRaise from './calf-raise.svg?raw'
import captainsChairLegRaise from './captains-chair-leg-raise.svg?raw'
import chestDip from './chest-dip.svg?raw'
import chestPressMachine from './chest-press-machine.svg?raw'
import chestSupportedRow from './chest-supported-row.svg?raw'
import crunch from './crunch.svg?raw'
import deadlift from './deadlift.svg?raw'
import dipMachine from './dip-machine.svg?raw'
import dumbbellBenchPress from './dumbbell-bench-press.svg?raw'
import dumbbellCurl from './dumbbell-curl.svg?raw'
import dumbbellSquat from './dumbbell-squat.svg?raw'
import dumbbellShoulderPress from './dumbbell-shoulder-press.svg?raw'
import facePull from './face-pull.svg?raw'
import frontRaise from './front-raise.svg?raw'
import frontSquat from './front-squat.svg?raw'
import gobletSquat from './goblet-squat.svg?raw'
import gluteBridge from './glute-bridge.svg?raw'
import gluteKickback from './glute-kickback.svg?raw'
import hackSquat from './hack-squat.svg?raw'
import hammerCurl from './hammer-curl.svg?raw'
import hangingLegRaise from './hanging-leg-raise.svg?raw'
import hipAbduction from './hip-abduction.svg?raw'
import hipAdduction from './hip-adduction.svg?raw'
import hipThrust from './hip-thrust.svg?raw'
import inclineBenchPress from './incline-bench-press.svg?raw'
import inclineChestPressMachine from './incline-chest-press-machine.svg?raw'
import inclineDumbbellPress from './incline-dumbbell-press.svg?raw'
import kettlebellSwing from './kettlebell-swing.svg?raw'
import latPulldown from './lat-pulldown.svg?raw'
import lateralRaiseMachine from './lateral-raise-machine.svg?raw'
import lateralRaise from './lateral-raise.svg?raw'
import legCurl from './leg-curl.svg?raw'
import legExtension from './leg-extension.svg?raw'
import legPress from './leg-press.svg?raw'
import machinePullover from './machine-pullover.svg?raw'
import mountainClimber from './mountain-climber.svg?raw'
import overheadCableTricepExtension from './overhead-cable-tricep-extension.svg?raw'
import overheadPress from './overhead-press.svg?raw'
import overheadTricepExtension from './overhead-tricep-extension.svg?raw'
import pecDeck from './pec-deck.svg?raw'
import plank from './plank.svg?raw'
import powerClean from './power-clean.svg?raw'
import preacherCurl from './preacher-curl.svg?raw'
import preacherCurlMachine from './preacher-curl-machine.svg?raw'
import pullUp from './pull-up.svg?raw'
import pushUp from './push-up.svg?raw'
import reverseFly from './reverse-fly.svg?raw'
import reversePecDeck from './reverse-pec-deck.svg?raw'
import reverseSledDrag from './reverse-sled-drag.svg?raw'
import romanianDeadlift from './romanian-deadlift.svg?raw'
import ropeHammerCurl from './rope-hammer-curl.svg?raw'
import russianTwist from './russian-twist.svg?raw'
import seatedCableRow from './seated-cable-row.svg?raw'
import seatedCalfRaise from './seated-calf-raise.svg?raw'
import seatedBackExtension from './seated-back-extension.svg?raw'
import seatedLegCurl from './seated-leg-curl.svg?raw'
import shoulderPressMachine from './shoulder-press-machine.svg?raw'
import shrug from './shrug.svg?raw'
import singleArmDumbbellRow from './single-arm-dumbbell-row.svg?raw'
import singleLegRomanianDeadlift from './single-leg-romanian-deadlift.svg?raw'
import sitUp from './sit-up.svg?raw'
import skullCrusher from './skull-crusher.svg?raw'
import smithMachineBenchPress from './smith-machine-bench-press.svg?raw'
import smithMachineOverheadPress from './smith-machine-overhead-press.svg?raw'
import smithMachineRow from './smith-machine-row.svg?raw'
import smithMachineSquat from './smith-machine-squat.svg?raw'
import squat from './squat.svg?raw'
import stepUp from './step-up.svg?raw'
import straightArmPulldown from './straight-arm-pulldown.svg?raw'
import tBarRow from './t-bar-row.svg?raw'
import thruster from './thruster.svg?raw'
import torsoRotation from './torso-rotation.svg?raw'
import tricepDip from './tricep-dip.svg?raw'
import tricepExtensionMachine from './tricep-extension-machine.svg?raw'
import tricepPushdown from './tricep-pushdown.svg?raw'
import turkishGetUp from './turkish-get-up.svg?raw'
import walkingLunge from './walking-lunge.svg?raw'
import wallSit from './wall-sit.svg?raw'
import weightedCrunch from './weighted-crunch.svg?raw'
import weightedSitUp from './weighted-sit-up.svg?raw'

export const EXERCISE_ART_IMAGES: Record<string, string> = {
  'bench-press': benchPress,
  'incline-bench-press': inclineBenchPress,
  'dumbbell-bench-press': dumbbellBenchPress,
  'incline-dumbbell-press': inclineDumbbellPress,
  'chest-press-machine': chestPressMachine,
  'incline-chest-press-machine': inclineChestPressMachine,
  'smith-machine-bench-press': smithMachineBenchPress,
  'pec-deck': pecDeck,
  'cable-crossover': cableCrossover,
  'push-up': pushUp,
  'chest-dip': chestDip,
  'assisted-dip': assistedDip,
  deadlift: deadlift,
  'barbell-row': barbellRow,
  'smith-machine-row': smithMachineRow,
  'pull-up': pullUp,
  'assisted-pull-up': assistedPullUp,
  'lat-pulldown': latPulldown,
  'straight-arm-pulldown': straightArmPulldown,
  'seated-cable-row': seatedCableRow,
  't-bar-row': tBarRow,
  'chest-supported-row': chestSupportedRow,
  'machine-pullover': machinePullover,
  'single-arm-dumbbell-row': singleArmDumbbellRow,
  'face-pull': facePull,
  squat: squat,
  'front-squat': frontSquat,
  'goblet-squat': gobletSquat,
  'dumbbell-squat': dumbbellSquat,
  'smith-machine-squat': smithMachineSquat,
  'hack-squat': hackSquat,
  'leg-press': legPress,
  'romanian-deadlift': romanianDeadlift,
  'single-leg-romanian-deadlift': singleLegRomanianDeadlift,
  'leg-curl': legCurl,
  'seated-leg-curl': seatedLegCurl,
  'band-hamstring-curl': bandHamstringCurl,
  'leg-extension': legExtension,
  'walking-lunge': walkingLunge,
  'step-up': stepUp,
  'calf-raise': calfRaise,
  'seated-calf-raise': seatedCalfRaise,
  'hip-thrust': hipThrust,
  'glute-bridge': gluteBridge,
  'cable-pull-through': cablePullThrough,
  'hip-abduction': hipAbduction,
  'hip-adduction': hipAdduction,
  'glute-kickback': gluteKickback,
  'back-extension': backExtension,
  'seated-back-extension': seatedBackExtension,
  'bulgarian-split-squat': bulgarianSplitSquat,
  'wall-sit': wallSit,
  'reverse-sled-drag': reverseSledDrag,
  'overhead-press': overheadPress,
  'dumbbell-shoulder-press': dumbbellShoulderPress,
  'shoulder-press-machine': shoulderPressMachine,
  'smith-machine-overhead-press': smithMachineOverheadPress,
  'lateral-raise': lateralRaise,
  'cable-lateral-raise': cableLateralRaise,
  'lateral-raise-machine': lateralRaiseMachine,
  'front-raise': frontRaise,
  'reverse-fly': reverseFly,
  'reverse-pec-deck': reversePecDeck,
  'arnold-press': arnoldPress,
  shrug: shrug,
  'barbell-curl': barbellCurl,
  'dumbbell-curl': dumbbellCurl,
  'hammer-curl': hammerCurl,
  'cable-curl': cableCurl,
  'rope-hammer-curl': ropeHammerCurl,
  'preacher-curl': preacherCurl,
  'preacher-curl-machine': preacherCurlMachine,
  'tricep-pushdown': tricepPushdown,
  'skull-crusher': skullCrusher,
  'overhead-tricep-extension': overheadTricepExtension,
  'overhead-cable-tricep-extension': overheadCableTricepExtension,
  'tricep-extension-machine': tricepExtensionMachine,
  'dip-machine': dipMachine,
  'tricep-dip': tricepDip,
  plank: plank,
  crunch: crunch,
  'weighted-crunch': weightedCrunch,
  'sit-up': sitUp,
  'weighted-sit-up': weightedSitUp,
  'ab-crunch-machine': abCrunchMachine,
  'hanging-leg-raise': hangingLegRaise,
  'captains-chair-leg-raise': captainsChairLegRaise,
  'russian-twist': russianTwist,
  'torso-rotation': torsoRotation,
  'cable-crunch': cableCrunch,
  'ab-wheel-rollout': abWheelRollout,
  'mountain-climber': mountainClimber,
  'power-clean': powerClean,
  thruster: thruster,
  burpee: burpee,
  'kettlebell-swing': kettlebellSwing,
  'turkish-get-up': turkishGetUp,
  'box-jump': boxJump,
}
