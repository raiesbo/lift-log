interface LiveAnnouncerProps {
  message: string
}

/**
 * Announces a mutation to assistive tech. The stamp is purely visual, so without this a
 * screen-reader user logs a set and is told nothing at all.
 *
 * `role="status"` rather than `aria-live="assertive"`: a confirmation, not an interruption.
 *
 * **Feed it from `hooks/useAnnouncement.ts`, not a plain `useState`.** A live region is silent
 * when its text is unchanged, and identical consecutive messages are the normal case here — 3x5
 * at one load is the same sentence three times.
 */
function LiveAnnouncer({ message }: LiveAnnouncerProps) {
  return (
    <p className="sr-only" role="status">
      {message}
    </p>
  )
}

export default LiveAnnouncer
