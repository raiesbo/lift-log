import { useCallback, useState } from 'react'

/** Invisible, unspoken, and enough to make two identical announcements different strings. */
const ZERO_WIDTH_SPACE = '​'

/**
 * The message behind `LiveAnnouncer`, for pages that confirm a mutation to assistive tech.
 *
 * It exists because announcing the same thing twice silently failed twice over. A live region
 * only speaks when its text content *changes*, so logging 3x5 at 100kg — the most ordinary
 * prescription there is — announced set 1 and then went quiet for sets 2 and 3; likewise two
 * removals in a row. And the text never reached the DOM to begin with, because setting React
 * state to an identical string bails out of the render entirely.
 *
 * The counter fixes the render, and the alternating zero-width space fixes the region: the
 * content differs while not one spoken word does.
 */
export function useAnnouncement() {
  const [announcement, setAnnouncement] = useState({ text: '', count: 0 })

  const announce = useCallback((text: string) => {
    setAnnouncement((current) => ({ text, count: current.count + 1 }))
  }, [])

  const message =
    announcement.text && announcement.count % 2 === 0
      ? `${announcement.text}${ZERO_WIDTH_SPACE}`
      : announcement.text

  return { message, announce }
}
