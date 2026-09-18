/*
 * Pulls the split chunks in once the Log page is interactive, in the order a session reaches for
 * them. Splitting alone would move the cost rather than remove it — the first tap on a tab would
 * pay it, mid-set, which is the one moment this app is not allowed to stall. Idle time after
 * first paint is free; the browser yields this back to input.
 *
 * Each import is fired on its own idle slice rather than all at once, so a long task never forms,
 * and the order is likeliest-and-lightest first. Parsing a chunk is not interruptible once it
 * starts, so the charting library — which is larger than every other chunk put together — goes
 * last, furthest from the moment the Log page became usable.
 *
 * Failures are swallowed by design. Offline before workbox finished precaching is a normal state,
 * and a warm that doesn't land costs nothing — the route's own `lazy` will fetch it again.
 */
const WARM: Array<() => Promise<unknown>> = [
  () => import('../pages/History'),
  () => import('../pages/Plan'),
  () => import('../pages/Exercises'),
  () => import('../pages/WorkoutDetail'),
  () => import('../pages/RoutineEditor'),
  () => import('../components/SettingsDrawerBody'),
  () => import('../components/TrendCharts'),
]

const onIdle: (callback: () => void) => void =
  typeof requestIdleCallback === 'function'
    ? (callback) => requestIdleCallback(callback, { timeout: 4000 })
    : (callback) => void setTimeout(callback, 200)

let warmed = false

export function warmRoutes(): void {
  if (warmed) return
  warmed = true

  function next(index: number) {
    if (index >= WARM.length) return
    onIdle(() => {
      void WARM[index]()
        .catch(() => {})
        .then(() => next(index + 1))
    })
  }

  next(0)
}
