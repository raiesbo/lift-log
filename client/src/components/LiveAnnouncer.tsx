interface LiveAnnouncerProps {
  message: string
}

/**
 * Announces a mutation to assistive tech. The stamp is this app's entire confirmation
 * vocabulary and it is purely visual — a washed row that holds for 2.6s — so without this a
 * screen-reader user logs a set and is told nothing at all.
 *
 * `role="status"` rather than `aria-live="assertive"`: logging a set is a confirmation, not an
 * interruption, and the user is mid-task with a keyboard or a switch.
 *
 * Feed it from `hooks/useAnnouncement.ts` rather than from a plain `useState`. A live region is
 * silent when its text is unchanged, and identical consecutive messages are the normal case
 * here — 3x5 at the same load is one sentence three times. The hook makes each one differ.
 */
function LiveAnnouncer({ message }: LiveAnnouncerProps) {
  return (
    <p className="sr-only" role="status">
      {message}
    </p>
  )
}

export default LiveAnnouncer
