import { createContext, useContext } from 'react'
import { useNavigate } from 'react-router'

/*
 * Every in-app link that changes the page resolves through here, so travel direction is decided
 * once — in `travelBetween` — instead of being guessed per link. A component rendered outside
 * the rail falls back to a plain navigation rather than breaking.
 */
const RailNavContext = createContext<((to: string) => void) | null>(null)

export const RailNavProvider = RailNavContext.Provider

export function useRailNavigate(): (to: string) => void {
  const onRail = useContext(RailNavContext)
  const navigate = useNavigate()
  return onRail ?? ((to: string) => void navigate(to))
}
