export interface RailTab {
  path: string
  label: string
}

/*
 * The four bays along one wall, in the order you walk past them. The header's tabs, the swipe
 * gesture and the travelling floor-tape stub all read this one list, so the rail cannot drift
 * out of step with the signage above it.
 */
export const RAIL_TABS: RailTab[] = [
  { path: '/', label: 'Log' },
  { path: '/plan', label: 'Plan' },
  { path: '/exercises', label: 'Exercises' },
  { path: '/history', label: 'History' },
]

export type Travel = 'next' | 'prev' | 'in' | 'out' | 'none'

function normalize(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
}

function depth(pathname: string): number {
  return normalize(pathname).split('/').filter(Boolean).length
}

/** The bay you can swipe out of. Detail pages hang off a bay; they are not stops on the rail. */
export function railIndex(pathname: string): number {
  const path = normalize(pathname)
  return RAIL_TABS.findIndex((tab) => tab.path === path)
}

/**
 * The bay you are standing in, which a detail page shares with the tab that opened it — the
 * same match `NavLink` makes, so the stub marks the tab that is showing as current.
 */
export function railMatchIndex(pathname: string): number {
  const path = normalize(pathname)
  const nested = RAIL_TABS.findIndex((tab) => tab.path !== '/' && path.startsWith(`${tab.path}/`))
  return nested === -1 ? railIndex(path) : nested
}

/**
 * Which way the room moves. Two bays on the rail are lateral travel; a page hanging off the
 * bay you are in is depth. Anything else (a detail page straight to another tab) falls back to
 * the rail order, because that is the relationship the header is showing the user.
 */
export function travelBetween(from: string, to: string): Travel {
  const a = normalize(from)
  const b = normalize(to)
  if (a === b) return 'none'

  const fromIndex = railIndex(a)
  const toIndex = railIndex(b)
  if (fromIndex !== -1 && toIndex !== -1) return toIndex > fromIndex ? 'next' : 'prev'

  if (b.startsWith(`${a}/`)) return 'in'
  if (a.startsWith(`${b}/`)) return 'out'

  const fromBay = railMatchIndex(a)
  const toBay = railMatchIndex(b)
  if (fromBay !== -1 && toBay !== -1 && fromBay !== toBay) return toBay > fromBay ? 'next' : 'prev'

  return depth(b) > depth(a) ? 'in' : 'out'
}
