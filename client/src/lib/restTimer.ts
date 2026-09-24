/**
 * Past the target by this much, a rest is not a rest any more — the session ended, or the phone
 * went back in a pocket — and the timer clears itself rather than counting up for an hour.
 */
export const REST_ABANDONED_AFTER_MS = 10 * 60 * 1000

/** The screen stays awake this long past the target, so "rest over" is still lit when you look. */
export const REST_WAKE_GRACE_MS = 60 * 1000

/**
 * A crossing seen later than this — the app was suspended through it — is reported on screen but
 * not buzzed or spoken: a vibration five minutes late announces nothing but the resume.
 */
export const REST_ALERT_WINDOW_MS = 3000

/** `m:ss`, the way a gym clock reads. Negative input reads as zero. */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export type RestPhase = 'resting' | 'over' | 'abandoned'

export function restPhase(elapsedMs: number, targetSeconds: number): RestPhase {
  const targetMs = targetSeconds * 1000
  if (elapsedMs >= targetMs + REST_ABANDONED_AFTER_MS) return 'abandoned'
  return elapsedMs >= targetMs ? 'over' : 'resting'
}
