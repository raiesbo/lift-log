import type { MouseEvent, ReactNode } from 'react'
import { Link } from 'react-router'
import { useRailNavigate } from '../layout/railNav'

interface RailLinkProps {
  to: string
  className?: string
  'aria-label'?: string
  children: ReactNode
}

/** A `Link` that leaves along the rail. Still a real anchor, so it still opens in a new tab. */
export function RailLink({ to, className, children, ...rest }: RailLinkProps) {
  const railNavigate = useRailNavigate()

  return (
    <Link
      to={to}
      className={className}
      aria-label={rest['aria-label']}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        // A modified click belongs to the browser: "open in a new tab" still means new tab.
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
          return
        }
        event.preventDefault()
        railNavigate(to)
      }}
    >
      {children}
    </Link>
  )
}
