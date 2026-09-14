import { useCallback, useState } from 'react'

/** Invisible, unspoken, and enough to make two identical announcements different strings. */
const ZERO_WIDTH_SPACE = '​'

/**
 * The message behind `LiveAnnouncer`. Announcing the same thing twice fails twice over: setting
 * React state to an identical string bails out of the render, and a live region only speaks when
 * its text content *changes* — so logging 3x5 at one load announced set 1 and went quiet.
 *
 * The counter fixes the render, the alternating zero-width space fixes the region: the content
 * differs while not one spoken word does.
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
