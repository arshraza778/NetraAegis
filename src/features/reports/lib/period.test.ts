import { describe, expect, it } from 'vitest'

import { formatDay, makeBuckets, parseDay, resolvePeriod, shiftDate, toDay } from './period'

const NOW = new Date(2026, 11, 12, 10, 30).getTime() // Sat 12 Dec 2026
const p = (patch: Partial<Parameters<typeof resolvePeriod>[0]> = {}) => resolvePeriod({ view: 'daily', date: '', from: '', to: '', ...patch }, NOW)
const at = (y: number, m: number, d: number, h = 0, min = 0, s = 0, ms = 0) => new Date(y, m - 1, d, h, min, s, ms).getTime()

describe('parseDay / toDay', () => {
  it('accepts real local dates only', () => {
    expect(parseDay('2026-12-12')?.getDate()).toBe(12)
    expect(parseDay('2026-02-31')).toBeUndefined()
    expect(parseDay('2026-13-01')).toBeUndefined()
    expect(parseDay('12/12/2026')).toBeUndefined()
    expect(parseDay('')).toBeUndefined()
    expect(parseDay('2028-02-29')).toBeDefined() // leap day
    expect(parseDay('2027-02-29')).toBeUndefined()
  })

  it('round-trips', () => {
    expect(toDay(parseDay('2026-01-05') as Date)).toBe('2026-01-05')
    expect(toDay(NOW)).toBe('2026-12-12')
  })
})

describe('resolvePeriod', () => {
  it('daily: the whole local day, today by default', () => {
    const d = p()
    expect(d).toMatchObject({ mode: 'daily', granularity: 'hour', days: 1, inverted: false })
    expect(d.start).toBe(at(2026, 12, 12))
    expect(d.end).toBe(at(2026, 12, 12, 23, 59, 59, 999))
    expect(d.label).toBe('Sat, 12 Dec 2026')
    expect(p({ date: '2026-03-01' }).start).toBe(at(2026, 3, 1))
    expect(p({ date: 'junk' }).start).toBe(at(2026, 12, 12)) // invalid falls back to today
  })

  it('weekly: Monday to Sunday containing the date', () => {
    const w = p({ view: 'weekly', date: '2026-12-12' }) // a Saturday
    expect(w).toMatchObject({ mode: 'weekly', granularity: 'day', days: 7 })
    expect(w.start).toBe(at(2026, 12, 7))
    expect(w.end).toBe(at(2026, 12, 13, 23, 59, 59, 999))
    expect(p({ view: 'weekly', date: '2026-12-13' }).start).toBe(at(2026, 12, 7)) // Sunday belongs to the same week
    expect(p({ view: 'weekly', date: '2026-12-14' }).start).toBe(at(2026, 12, 14)) // next Monday starts a new week
  })

  it('monthly: the calendar month, with its real length', () => {
    expect(p({ view: 'monthly', date: '2026-12-12' })).toMatchObject({ days: 31, label: 'December 2026' })
    expect(p({ view: 'monthly', date: '2028-02-10' }).days).toBe(29)
    expect(p({ view: 'monthly', date: '2027-02-10' }).days).toBe(28)
    const nov = p({ view: 'monthly', date: '2026-11-30' })
    expect(nov.start).toBe(at(2026, 11, 1))
    expect(nov.end).toBe(at(2026, 11, 30, 23, 59, 59, 999))
  })

  it('custom range overrides the view and picks a granularity', () => {
    const one = p({ view: 'monthly', from: '2026-12-11', to: '2026-12-11' })
    expect(one).toMatchObject({ mode: 'custom', days: 1, granularity: 'hour', label: 'Fri, 11 Dec 2026' })
    expect(p({ from: '2026-12-11', to: '2026-12-12' })).toMatchObject({ days: 2, granularity: 'hour' })
    expect(p({ from: '2026-12-01', to: '2026-12-12' })).toMatchObject({ days: 12, granularity: 'day' })
    expect(p({ from: '2026-01-01', to: '2026-12-12' })).toMatchObject({ granularity: 'week' })
    expect(p({ from: '2026-12-10' })).toMatchObject({ mode: 'custom', days: 1 }) // a single date means that day
    expect(p({ to: '2026-12-10' })).toMatchObject({ mode: 'custom', days: 1 })
    expect(p({ from: '2026-12-01', to: '2026-12-12' }).label).toBe('Tue, 1 Dec 2026 – Sat, 12 Dec 2026')
  })

  it('flags an inverted custom range and clamps one longer than a year', () => {
    const inv = p({ from: '2026-12-12', to: '2026-12-01' })
    expect(inv.inverted).toBe(true)
    expect(makeBuckets(inv)).toEqual([])
    const long = p({ from: '2020-01-01', to: '2026-12-12' })
    expect(long).toMatchObject({ clamped: true, days: 366 })
    expect(long.end).toBe(at(2020, 12, 31, 23, 59, 59, 999))
  })
})

describe('shiftDate', () => {
  it('moves by a day, a week or a month', () => {
    expect(shiftDate('daily', '2026-12-12', -1, NOW)).toBe('2026-12-11')
    expect(shiftDate('daily', '2026-12-31', 1, NOW)).toBe('2027-01-01')
    expect(shiftDate('weekly', '2026-12-12', 1, NOW)).toBe('2026-12-19')
    expect(shiftDate('monthly', '2026-12-31', 1, NOW)).toBe('2027-01-01')
    expect(shiftDate('monthly', '2026-03-31', -1, NOW)).toBe('2026-02-01')
    expect(shiftDate('daily', '', -1, NOW)).toBe('2026-12-11') // today by default
  })
})

describe('makeBuckets', () => {
  it('daily: 24 hourly buckets that tile the day with no gaps or overlaps', () => {
    const period = p({ date: '2026-12-12' })
    const b = makeBuckets(period)
    expect(b).toHaveLength(24)
    expect(b[0].label).toBe('00:00')
    expect(b[0].start).toBe(period.start)
    expect(b[23].end).toBe(period.end)
    for (let i = 1; i < b.length; i++) expect(b[i].start).toBe(b[i - 1].end + 1)
  })

  it('weekly: 7 day buckets, monthly: one per day, custom two days: 48 hours', () => {
    expect(makeBuckets(p({ view: 'weekly' })).map((x) => x.label)).toEqual(['Mon 7', 'Tue 8', 'Wed 9', 'Thu 10', 'Fri 11', 'Sat 12', 'Sun 13'])
    expect(makeBuckets(p({ view: 'monthly' }))).toHaveLength(31)
    expect(makeBuckets(p({ from: '2026-12-11', to: '2026-12-12' }))).toHaveLength(48)
  })

  it('custom long range: weekly buckets cover the whole range', () => {
    const period = p({ from: '2026-01-01', to: '2026-12-12' })
    const b = makeBuckets(period)
    expect(b[0].start).toBeLessThanOrEqual(period.start)
    expect(b[b.length - 1].end).toBeGreaterThanOrEqual(period.end)
  })

  it('formats days', () => {
    expect(formatDay(at(2026, 12, 12))).toBe('Sat, 12 Dec 2026')
  })
})
