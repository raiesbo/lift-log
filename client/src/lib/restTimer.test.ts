import { describe, expect, it } from 'vitest'
import { formatClock, REST_ABANDONED_AFTER_MS, restPhase } from './restTimer'

describe('formatClock', () => {
  it('reads minutes and zero-padded seconds', () => {
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(9.9)).toBe('0:09')
    expect(formatClock(90)).toBe('1:30')
    expect(formatClock(605)).toBe('10:05')
  })

  it('never reads negative', () => {
    expect(formatClock(-3)).toBe('0:00')
  })
})

describe('restPhase', () => {
  it('rests until the target, then is over', () => {
    expect(restPhase(89_999, 90)).toBe('resting')
    expect(restPhase(90_000, 90)).toBe('over')
  })

  it('is abandoned well past the target', () => {
    expect(restPhase(90_000 + REST_ABANDONED_AFTER_MS, 90)).toBe('abandoned')
  })
})
