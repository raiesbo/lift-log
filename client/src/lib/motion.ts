/**
 * Read once at module load, for the motion that runs from JS — scrolls and Recharts' mount
 * animation — which knows nothing about the CSS media query the rest of the app's motion honours.
 */
export const REDUCED_MOTION =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const SCROLL_BEHAVIOR: ScrollBehavior = REDUCED_MOTION ? 'auto' : 'smooth'
