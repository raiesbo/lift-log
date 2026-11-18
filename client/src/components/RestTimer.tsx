import { useEffect, useRef, useState } from 'react'
import { REST_ALERT_WINDOW_MS, REST_WAKE_GRACE_MS, formatClock, restPhase } from '../lib/restTimer'
import { useWakeLock } from '../hooks/useWakeLock'
import { useT } from '../store/localeStore'
import { useRestStore } from '../store/restStore'
import { useSettingsStore } from '../store/settingsStore'
import { XIcon } from './icons'
import './RestTimer.css'

const TICK_MS = 250

interface RestTimerProps {
  /** Called once when a rest reaches its target while the app is open — the page speaks it. */
  onRestOver: () => void
}

/**
 * The rest since the last logged set, floating above the tab bar (see RestTimer.css). It counts *up*,
 * and keeps counting past the target: how long you actually rested is the reading, the target is where
 * the capsule turns signal and the label changes. Nothing is ever judged against it.
 *
 * Only this component re-renders on the tick — the Log page underneath it does not.
 */
function RestTimer({ onRestOver }: RestTimerProps) {
  const t = useT()
  const targetSeconds = useSettingsStore((state) => state.restSeconds)
  const startedAt = useRestStore((state) => state.startedAt)
  const stop = useRestStore((state) => state.stop)
  const [now, setNow] = useState(() => Date.now())
  const alertedFor = useRef<number | null>(null)
  // Latest callback without re-subscribing the interval on every parent render.
  const onRestOverRef = useRef(onRestOver)
  useEffect(() => {
    onRestOverRef.current = onRestOver
  }, [onRestOver])

  useEffect(() => {
    if (startedAt === null || targetSeconds === null) return

    function tick() {
      const current = Date.now()
      setNow(current)
      if (startedAt === null || targetSeconds === null) return

      const elapsed = current - startedAt
      const phase = restPhase(elapsed, targetSeconds)
      if (phase === 'abandoned') {
        stop()
        return
      }
      if (phase === 'over' && alertedFor.current !== startedAt) {
        alertedFor.current = startedAt
        if (elapsed - targetSeconds * 1000 < REST_ALERT_WINDOW_MS) {
          // Android only; iOS has no vibration API, which is why the label and the bar carry it.
          navigator.vibrate?.([200, 100, 200])
          onRestOverRef.current()
        }
      }
    }

    tick()
    const interval = setInterval(tick, TICK_MS)
    return () => clearInterval(interval)
  }, [startedAt, targetSeconds, stop])

  const elapsedMs = startedAt === null ? 0 : Math.max(0, now - startedAt)
  const phase = targetSeconds === null ? 'abandoned' : restPhase(elapsedMs, targetSeconds)
  const visible = startedAt !== null && targetSeconds !== null && phase !== 'abandoned'
  useWakeLock(visible && targetSeconds !== null && elapsedMs < targetSeconds * 1000 + REST_WAKE_GRACE_MS)

  if (!visible || targetSeconds === null) return null

  const over = phase === 'over'
  const fraction = Math.min(1, elapsedMs / (targetSeconds * 1000))

  return (
    <div className="rest-timer glass" data-over={over || undefined}>
      <div className="rest-timer-head">
        <span className="mono rest-timer-label">{over ? t('rest.over') : t('rest.label')}</span>
        {/* `timer` is a live region that stays quiet by default — a tick read aloud four times a
            second would drown out everything else the page says. The crossing is spoken once. */}
        <span className="rest-timer-clock" role="timer">
          {formatClock(elapsedMs / 1000)}
          <span className="rest-timer-target">/ {formatClock(targetSeconds)}</span>
        </span>
        <button type="button" className="icon-button" onClick={stop} aria-label={t('rest.stop')}>
          <XIcon />
        </button>
      </div>
      <div className="rest-timer-bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${fraction})` }} />
      </div>
    </div>
  )
}

export default RestTimer
