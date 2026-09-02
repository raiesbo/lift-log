import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { RAIL_TABS, railIndex, railMatchIndex, travelBetween, type Travel } from '../lib/navRail'

/*
 * THE RAIL — how the app moves between rooms.
 *
 * The four tabs are four bays along one wall. Changing tab is lateral travel along that wall,
 * whether you drag it or tap it, so both run the same two-beat sequence: the wall you are on
 * clears to the side, the next bay's wall sign stands bare on the mat for a beat, the next wall
 * slides in over it. Opening a routine or a past workout is not travel along the wall — it is
 * stepping up to one placard — so it moves in depth instead.
 *
 * Two rules hold this together and are easy to break by accident:
 *
 *   1. `travelBetween` is the only place direction is decided. Every navigation — dragged,
 *      tapped, or popped by the system back button — resolves through it, so a page can never
 *      arrive from one side and leave to the same one.
 *   2. The exit animation fills forwards. The track has to still be held off-screen when React
 *      commits the incoming page, or the new page paints at rest for one frame before the
 *      enter animation picks it up.
 */

export interface RailBay {
  label: string
  side: 'left' | 'right'
}

/*
 * The curves are system tokens, declared once in index.css. Read them rather than restating
 * them here, so retiming the world's motion cannot leave the rail on the old curve. Cached
 * because a keyframe is built on every drag release.
 */
let curves: Record<'in' | 'out', string> | null = null
function ease(direction: 'in' | 'out'): string {
  if (!curves) {
    const root = getComputedStyle(document.documentElement)
    curves = {
      out: root.getPropertyValue('--ease-out').trim() || 'ease-out',
      in: root.getPropertyValue('--ease-in').trim() || 'ease-in',
    }
  }
  return curves[direction]
}

/* Leaving is quicker than arriving: you have already decided, and only the arrival is read. */
const EXIT_MS = 150
const ENTER_MS = 230
const DEPTH_EXIT_MS = 130
const DEPTH_ENTER_MS = 230
/* An abandoned drag is not a navigation, so the wall returns rather than arriving. */
const SETTLE_MS = 200
const REDUCED_MS = 120

/* Past a quarter of the column, or a flick faster than this, the wall keeps going. */
const COMMIT_FRACTION = 0.25
const FLICK_VELOCITY = 0.4
const FLICK_DISTANCE = 36
/* The signage leads the room: the stub reaches the next tab at this much of the drag. */
const STUB_LEAD = 0.6

/* Below this the gesture is undecided; at it the dominant axis wins and the other is released. */
const AXIS_LOCK = 10
/* A near-diagonal scroll must not steal a tab, so horizontal has to be clearly horizontal. */
const AXIS_RATIO = 1.3

/* The rail has ends. Dragging past one is resisted rather than blocked, so the end is felt. */
const END_RESISTANCE = 4
const END_TRAVEL = 56

/*
 * Reduced motion keeps the gesture and its confirmation and loses only the sweep: the wall
 * gives a nudge under the thumb instead of crossing the screen, and the commit is a fade. The
 * decision still reads the distance the finger actually moved, so the gesture is unchanged.
 */
const REDUCED_TRAVEL = 40

/* Controls that consume a horizontal drag of their own. A swipe starting here is theirs. */
const NO_SWIPE = 'input, select, textarea, [data-no-swipe], .recharts-wrapper'

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function currentX(element: HTMLElement): number {
  const { transform } = getComputedStyle(element)
  if (!transform || transform === 'none') return 0
  return new DOMMatrixReadOnly(transform).m41
}

export interface StubHandle {
  /** Follow a drag: no transition, `t` is progress from `fromIndex` to `toIndex`. */
  trackStub(fromIndex: number, toIndex: number, t: number): void
  /** Lead a tap: run to `toIndex` over `duration`, ahead of the wall it belongs to. */
  travelStub(toIndex: number, duration: number): void
  /** Return to whichever tab is actually current. */
  releaseStub(): void
}

export function useNavRail(stubRef: RefObject<StubHandle | null>, enabled: boolean) {
  const location = useLocation()
  const navigate = useNavigate()

  const trackRef = useRef<HTMLDivElement>(null)
  const animationRef = useRef<Animation | null>(null)
  const phase = useRef<'idle' | 'dragging' | 'exiting' | 'entering'>('idle')
  /* Also the *current* path once the arrival effect below has run. */
  const previousPath = useRef(location.pathname)
  const scrollPositions = useRef(new Map<string, number>())
  /* A drag that ends on a link would otherwise fire that link's click on release. */
  const swallowClick = useRef(false)

  const [bay, setBay] = useState<RailBay | null>(null)
  const [dragging, setDragging] = useState(false)

  // Where each page was left. Recorded as it happens rather than at navigation time: by the
  // time the arrival effect runs, React has already swapped in a page that may be shorter, and
  // the browser has already clamped the scroll we were trying to remember.
  useEffect(() => {
    const record = () => scrollPositions.current.set(previousPath.current, window.scrollY)
    window.addEventListener('scroll', record, { passive: true })
    return () => window.removeEventListener('scroll', record)
  }, [])

  const play = useCallback((keyframes: Keyframe[], duration: number, easing: string) => {
    const track = trackRef.current
    if (!track) return null
    const animation = track.animate(keyframes, { duration, easing, fill: 'forwards' })
    animationRef.current?.cancel()
    animationRef.current = animation
    return animation
  }, [])

  const rest = useCallback((animation: Animation) => {
    void animation.finished
      .then(() => {
        if (animationRef.current !== animation) return
        // The end state is the resting state, so dropping the fill cannot flash — but the
        // inline transform a drag wrote is still underneath it, and cancelling hands the page
        // straight back to it and strands it off-centre. Clear it in the same tick.
        if (trackRef.current) {
          trackRef.current.style.transform = ''
          trackRef.current.style.willChange = ''
        }
        animation.cancel()
        animationRef.current = null
        phase.current = 'idle'
        setBay(null)
      })
      .catch(() => {})
  }, [])

  // ── Arrival ────────────────────────────────────────────────────────────────────
  // Runs for every pathname change, including a system back button we never saw coming, so a
  // popped navigation is animated by the same rules as a tapped one.
  useLayoutEffect(() => {
    const from = previousPath.current
    const to = location.pathname
    if (from === to) return
    previousPath.current = to

    const track = trackRef.current
    if (!track) return
    const travel = travelBetween(from, to)

    phase.current = 'entering'
    track.style.willChange = 'transform'

    if (travel === 'out') {
      // Only stepping back out of a detail returns you to what you were reading. The list it
      // returns to loads its rows off the device, so for the first few frames the document is
      // too short and the browser clamps the restore to the top. Re-apply it while the page is
      // still arriving; the moment it is tall enough the scroll lands and this stops.
      const target = scrollPositions.current.get(to) ?? 0
      const restore = () => {
        window.scrollTo(0, target)
        if (phase.current === 'entering' && window.scrollY < target) requestAnimationFrame(restore)
      }
      restore()
    } else {
      // Every other arrival is a new room, and a new room starts at its sign.
      window.scrollTo(0, 0)
    }

    let animation: Animation | null
    if (prefersReducedMotion()) {
      animation = play([{ opacity: 0 }, { opacity: 1 }], REDUCED_MS, 'ease-out')
    } else if (travel === 'next' || travel === 'prev') {
      const origin = travel === 'next' ? track.offsetWidth : -track.offsetWidth
      animation = play(
        [{ transform: `translateX(${origin}px)` }, { transform: 'translateX(0px)' }],
        ENTER_MS,
        ease('out'),
      )
    } else {
      // Depth, not distance: the placard you asked for comes forward, the wall behind recedes.
      const rise = travel === 'in' ? '10px' : '-6px'
      const scale = travel === 'in' ? 0.988 : 1.012
      animation = play(
        [
          { transform: `translateY(${rise}) scale(${scale})`, opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        DEPTH_ENTER_MS,
        ease('out'),
      )
    }

    stubRef.current?.releaseStub()
    if (animation) rest(animation)
    else {
      phase.current = 'idle'
      setBay(null)
    }
  }, [location.pathname, play, rest, stubRef])

  // ── Departure ──────────────────────────────────────────────────────────────────
  const depart = useCallback(
    (to: string, travel: Travel, fromOffset: number) => {
      const track = trackRef.current
      if (!track || travel === 'none') {
        navigate(to)
        return
      }

      phase.current = 'exiting'
      track.style.willChange = 'transform'

      let animation: Animation | null
      if (prefersReducedMotion()) {
        animation = play([{ opacity: 1 }, { opacity: 0 }], REDUCED_MS, 'ease-in')
      } else if (travel === 'next' || travel === 'prev') {
        const width = track.offsetWidth
        const target = travel === 'next' ? -width : width
        // A drag that already covered most of the distance only pays for the remainder.
        const remaining = Math.abs(target - fromOffset) / width
        animation = play(
          [{ transform: `translateX(${fromOffset}px)` }, { transform: `translateX(${target}px)` }],
          Math.max(90, EXIT_MS * remaining),
          ease(fromOffset === 0 ? 'in' : 'out'),
        )
      } else {
        const sink = travel === 'in' ? '-6px' : '6px'
        const scale = travel === 'in' ? 1.012 : 0.988
        animation = play(
          [
            { transform: 'none', opacity: 1 },
            { transform: `translateY(${sink}) scale(${scale})`, opacity: 0 },
          ],
          DEPTH_EXIT_MS,
          ease('in'),
        )
      }

      if (!animation) {
        navigate(to)
        return
      }
      void animation.finished.then(() => navigate(to)).catch(() => {})
    },
    [navigate, play],
  )

  const showBay = useCallback((travel: Travel, to: string) => {
    if (travel !== 'next' && travel !== 'prev') return
    if (prefersReducedMotion()) return
    const index = railMatchIndex(to)
    if (index === -1) return
    setBay({ label: RAIL_TABS[index].label, side: travel === 'next' ? 'right' : 'left' })
  }, [])

  /** Tap-driven travel: the same sequence a drag runs, started from rest. */
  const navigateOnRail = useCallback(
    (to: string) => {
      if (phase.current === 'exiting' || phase.current === 'dragging') return
      const travel = travelBetween(location.pathname, to)
      if (travel === 'none') return
      showBay(travel, to)
      if (travel === 'next' || travel === 'prev') {
        stubRef.current?.travelStub(railMatchIndex(to), EXIT_MS + 60)
      }
      depart(to, travel, 0)
    },
    [depart, location.pathname, showBay, stubRef],
  )

  // ── The drag ───────────────────────────────────────────────────────────────────
  const drag = useRef<{
    pointerId: number
    startX: number
    startY: number
    lastX: number
    lastTime: number
    velocity: number
    base: number
    axis: 'unknown' | 'horizontal'
    index: number
    target: number | null
  } | null>(null)

  const settle = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const animation = play(
      [{ transform: `translateX(${currentX(track)}px)` }, { transform: 'translateX(0px)' }],
      prefersReducedMotion() ? REDUCED_MS : SETTLE_MS,
      ease('out'),
    )
    stubRef.current?.releaseStub()
    if (animation) rest(animation)
  }, [play, rest, stubRef])

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      swallowClick.current = false
      if (!enabled || !event.isPrimary) return
      // A mouse drag is a text selection. Pointer travel is the phone's gesture.
      if (event.pointerType === 'mouse') return
      if (phase.current === 'exiting') return
      const index = railIndex(location.pathname)
      if (index === -1) return
      if ((event.target as Element).closest?.(NO_SWIPE)) return

      drag.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastTime: event.timeStamp,
        velocity: 0,
        base: 0,
        axis: 'unknown',
        index,
        target: null,
      }
    },
    [enabled, location.pathname],
  )

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const state = drag.current
      const track = trackRef.current
      if (!state || !track || state.pointerId !== event.pointerId) return

      const dx = event.clientX - state.startX
      const dy = event.clientY - state.startY

      if (state.axis === 'unknown') {
        if (Math.abs(dx) < AXIS_LOCK && Math.abs(dy) < AXIS_LOCK) return
        if (Math.abs(dx) <= Math.abs(dy) * AXIS_RATIO) {
          drag.current = null
          return
        }
        state.axis = 'horizontal'
        event.currentTarget.setPointerCapture(event.pointerId)
        // Taking hold of a wall still arriving picks it up where it is rather than snapping it.
        // Cancelling drops the fill, so the transform below has to land in this same tick.
        state.base = currentX(track)
        animationRef.current?.cancel()
        animationRef.current = null
        track.style.willChange = 'transform'
        phase.current = 'dragging'
        swallowClick.current = true
        setDragging(true)
      }

      const elapsed = event.timeStamp - state.lastTime
      if (elapsed > 0) {
        state.velocity = (event.clientX - state.lastX) / elapsed
        state.lastX = event.clientX
        state.lastTime = event.timeStamp
      }

      // The wall does not jump the lock distance the moment the axis is decided.
      const travelled = dx - Math.sign(dx) * AXIS_LOCK
      const target = state.index + (travelled < 0 ? 1 : -1)
      const onRail = target >= 0 && target < RAIL_TABS.length
      const width = track.offsetWidth

      let offset: number
      if (!onRail) {
        offset = Math.sign(travelled) * Math.min(END_TRAVEL, Math.abs(travelled) / END_RESISTANCE)
      } else if (prefersReducedMotion()) {
        offset =
          Math.sign(travelled) * Math.min(REDUCED_TRAVEL, Math.abs(travelled) / END_RESISTANCE)
      } else {
        offset = Math.max(-width, Math.min(width, state.base + travelled))
      }
      track.style.transform = `translateX(${offset}px)`

      const nextTarget = onRail ? target : null
      if (nextTarget !== state.target) {
        state.target = nextTarget
        // Under reduced motion the wall only nudges, and a 40px reveal shows a clipped letter
        // rather than a sign. The stub and the lit tab carry the destination instead.
        setBay(
          nextTarget === null || prefersReducedMotion()
            ? null
            : { label: RAIL_TABS[nextTarget].label, side: travelled < 0 ? 'right' : 'left' },
        )
      }

      stubRef.current?.trackStub(
        state.index,
        nextTarget ?? state.index,
        nextTarget === null ? 0 : Math.min(1, Math.abs(travelled) / (width * STUB_LEAD)),
      )
    },
    [stubRef],
  )

  const onPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const state = drag.current
      const track = trackRef.current
      drag.current = null
      if (!state || !track || state.pointerId !== event.pointerId) return
      if (state.axis !== 'horizontal') return

      setDragging(false)
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }

      const travelled = event.clientX - state.startX
      const direction = Math.sign(travelled)
      const flicked =
        Math.abs(state.velocity) > FLICK_VELOCITY &&
        Math.sign(state.velocity) === direction &&
        Math.abs(travelled) > FLICK_DISTANCE
      const target = state.target
      const committed =
        target !== null && (Math.abs(travelled) > track.offsetWidth * COMMIT_FRACTION || flicked)

      if (!committed) {
        settle()
        return
      }

      stubRef.current?.travelStub(target, EXIT_MS)
      depart(RAIL_TABS[target].path, direction < 0 ? 'next' : 'prev', currentX(track))
    },
    [depart, settle, stubRef],
  )

  const onPointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const state = drag.current
      drag.current = null
      if (!state || state.pointerId !== event.pointerId || state.axis !== 'horizontal') return
      setDragging(false)
      settle()
    },
    [settle],
  )

  const onClickCapture = useCallback((event: ReactMouseEvent<HTMLDivElement>) => {
    if (!swallowClick.current) return
    swallowClick.current = false
    event.preventDefault()
    event.stopPropagation()
  }, [])

  return {
    trackRef,
    bay,
    dragging,
    navigateOnRail,
    railHandlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture },
  }
}
