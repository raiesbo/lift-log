import type { ReactNode } from 'react'

/**
 * Every icon in the app. They are named for the shape rather than the job, because the same
 * shape does several jobs — the X is a remove control four times and the drawer's close once —
 * and a name per job is how five copies of two paths came to be scattered across five files.
 * What an icon *means* at a call site is carried by the button's `aria-label`, not by this name.
 *
 * Size and weight stay per-icon defaults rather than one scale: the set is drawn on a 24px grid
 * and rendered from 14px to 32px, and the stroke has to be re-weighted by hand across that range
 * or the small ones go spindly and the large ones go blunt.
 */
interface IconProps {
  size?: number
  strokeWidth?: number
}

function Icon({ size, strokeWidth, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

export function XIcon({ size = 14, strokeWidth = 2.25 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Icon>
  )
}

export function PlusIcon({ size = 14, strokeWidth = 2.25 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  )
}

export function CheckIcon({ size = 16, strokeWidth = 2.5 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <path d="M20 6L9 17l-5-5" />
    </Icon>
  )
}

export function ChevronRightIcon({ size = 14, strokeWidth = 2 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <path d="M9 18l6-6-6-6" />
    </Icon>
  )
}

export function ChevronLeftIcon({ size = 18, strokeWidth = 2 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <path d="M15 18l-6-6 6-6" />
    </Icon>
  )
}

export function ChevronUpIcon({ size = 16, strokeWidth = 2 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <path d="M18 15l-6-6-6 6" />
    </Icon>
  )
}

export function ChevronDownIcon({ size = 16, strokeWidth = 2 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <path d="M6 9l6 6 6-6" />
    </Icon>
  )
}

export function PencilIcon({ size = 18, strokeWidth = 2 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4z" />
    </Icon>
  )
}

export function GearIcon({ size = 18, strokeWidth = 2 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1.08-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1.08 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
    </Icon>
  )
}

export function CalendarIcon({ size = 32, strokeWidth = 1.75 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </Icon>
  )
}

export function ListIcon({ size = 32, strokeWidth = 1.75 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
    </Icon>
  )
}

/* Drawn square-cornered rather than as a rounded triangle: this world's corners are machined. */
export function AlertIcon({ size = 32, strokeWidth = 1.75 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <path d="M12 3.5L21.5 20H2.5L12 3.5z" />
      <path d="M12 9.5v5M12 17.2h.01" />
    </Icon>
  )
}

export function DumbbellIcon({ size = 32, strokeWidth = 1.75 }: IconProps) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <path d="M6.5 6.5l11 11M4 9l3-3 2 2-3 3-2-2zM15 20l3-3-2-2-3 3 2 2zM17.5 6.5l-1.6 1.6M6.5 17.5l1.6-1.6" />
    </Icon>
  )
}

/* The one icon with a filled state: `Icon` sets `fill="none"` on the svg and the path's own `fill`
 * overrides it, so on and off are one shape rather than two drawings that can drift. */
export function StarIcon({ size = 18, strokeWidth = 1.75, filled = false }: IconProps & { filled?: boolean }) {
  return (
    <Icon size={size} strokeWidth={strokeWidth}>
      <path
        d="M12 3.5l2.6 5.5 5.9.85-4.25 4.2 1 5.95L12 17.2l-5.25 2.8 1-5.95L3.5 9.85l5.9-.85L12 3.5z"
        fill={filled ? 'currentColor' : 'none'}
      />
    </Icon>
  )
}
