import { describe, expect, it } from 'vitest'
import { dateTicks, roundTicks, timeAxis } from './axisTicks'
import { parseISODate } from './date'

describe('roundTicks', () => {
  it('lands a bench chart on plate-round figures', () => {
    expect(roundTicks(72, 113.4)).toEqual([70, 80, 90, 100, 110, 120])
  })

  it('covers a bodyweight range in whole kilos without repeating a label', () => {
    expect(roundTicks(79.7, 83.4)).toEqual([79, 80, 81, 82, 83, 84])
  })

  it('keeps a count on whole steps', () => {
    expect(roundTicks(1.8, 2.1, 1)).toEqual([1, 2, 3])
  })

  it('never goes below zero', () => {
    expect(roundTicks(-3, 12)).toEqual([0, 5, 10, 15])
  })
})

describe('dateTicks', () => {
  it('spreads ticks over the span on whole days, both ends included', () => {
    expect(dateTicks('2026-07-06', '2026-09-25')).toEqual(['2026-07-06', '2026-08-02', '2026-08-29', '2026-09-25'])
  })

  it('crosses a daylight-saving change without drifting a day', () => {
    expect(dateTicks('2026-03-20', '2026-04-02', 2)).toEqual(['2026-03-20', '2026-04-02'])
  })

  it('collapses to the one date when the span is empty', () => {
    expect(dateTicks('2026-09-25', '2026-09-25')).toEqual(['2026-09-25'])
  })
})

describe('timeAxis', () => {
  it('bounds the domain by both dates and puts its ticks on them', () => {
    const axis = timeAxis('2026-07-06', '2026-09-25')
    const at = (date: string) => parseISODate(date).getTime()

    expect(axis.domain).toEqual([at('2026-07-06'), at('2026-09-25')])
    expect(axis.ticks).toEqual(dateTicks('2026-07-06', '2026-09-25').map(at))
  })
})
