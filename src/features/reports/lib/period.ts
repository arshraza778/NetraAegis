import type { Granularity, ReportPeriod, ReportView, TrendBucket } from '../types'

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const DAY_MS = 86_400_000
const MAX_CUSTOM_DAYS = 366

const dayFormat = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const shortDay = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
const weekdayDay = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric' })
const monthYear = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' })

const part = (fmt: Intl.DateTimeFormat, ts: number, type: Intl.DateTimeFormatPartTypes) => fmt.formatToParts(ts).find((p) => p.type === type)?.value ?? ''
/** "Sat, 12 Dec 2026" */
export const formatDay = (ts: number) => `${part(dayFormat, ts, 'weekday')}, ${part(dayFormat, ts, 'day')} ${part(dayFormat, ts, 'month')} ${part(dayFormat, ts, 'year')}`

/** Parses `YYYY-MM-DD` as a local date; undefined for anything invalid (including 2026-02-31). */
export function parseDay(value: string): Date | undefined {
  if (!DAY_RE.test(value)) return undefined
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : undefined
}

export function toDay(value: Date | number): string {
  const d = new Date(value)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const endOfDay = (d: Date) => addDays(d, 1).getTime() - 1
/** Weeks run Monday to Sunday. */
const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7))
const dayCount = (a: Date, b: Date) => Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY_MS) + 1

export interface PeriodInput {
  view: ReportView
  /** Any day in the period; invalid or empty means today */
  date: string
  from: string
  to: string
}

/**
 * The reporting period for a view and anchor day, or for a custom From–To range
 * (which takes over as soon as either date is valid). Always in local time.
 */
export function resolvePeriod(input: PeriodInput, now: number): ReportPeriod {
  const customFrom = parseDay(input.from)
  const customTo = parseDay(input.to)

  if (customFrom || customTo) {
    const from = customFrom ?? (customTo as Date)
    let to = customTo ?? from
    const inverted = from.getTime() > to.getTime()
    const clamped = !inverted && dayCount(from, to) > MAX_CUSTOM_DAYS
    if (clamped) to = addDays(from, MAX_CUSTOM_DAYS - 1)
    const days = inverted ? 0 : dayCount(from, to)
    const granularity: Granularity = days <= 2 ? 'hour' : days <= 92 ? 'day' : 'week'
    const start = startOfDay(from).getTime()
    const end = inverted ? startOfDay(to).getTime() - 1 : endOfDay(to)
    const sameDay = dayCount(from, to) === 1
    const label = sameDay ? formatDay(start) : `${formatDay(start)} – ${formatDay(startOfDay(to).getTime())}`
    return { mode: 'custom', start, end, granularity, label, days, inverted, clamped }
  }

  const anchor = parseDay(input.date) ?? startOfDay(new Date(now))
  if (input.view === 'weekly') {
    const monday = mondayOf(anchor)
    const sunday = addDays(monday, 6)
    return { mode: 'weekly', start: monday.getTime(), end: endOfDay(sunday), granularity: 'day', label: `${formatDay(monday.getTime())} – ${formatDay(sunday.getTime())}`, days: 7, inverted: false, clamped: false }
  }
  if (input.view === 'monthly') {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
    const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0)
    return { mode: 'monthly', start: first.getTime(), end: endOfDay(last), granularity: 'day', label: monthYear.format(first), days: last.getDate(), inverted: false, clamped: false }
  }
  return { mode: 'daily', start: anchor.getTime(), end: endOfDay(anchor), granularity: 'hour', label: formatDay(anchor.getTime()), days: 1, inverted: false, clamped: false }
}

/** The anchor day for the previous (-1) or next (+1) period of a view. */
export function shiftDate(view: ReportView, date: string, direction: -1 | 1, now: number): string {
  const anchor = parseDay(date) ?? startOfDay(new Date(now))
  if (view === 'weekly') return toDay(addDays(anchor, 7 * direction))
  if (view === 'monthly') return toDay(new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1))
  return toDay(addDays(anchor, direction))
}

/** Empty chart buckets covering the period at its granularity. */
export function makeBuckets(period: ReportPeriod): TrendBucket[] {
  if (period.inverted || period.end < period.start) return []
  const buckets: TrendBucket[] = []
  const first = new Date(period.start)
  const lastDay = startOfDay(new Date(period.end))

  if (period.granularity === 'hour') {
    const multiDay = period.days > 1
    for (let d = startOfDay(first); d.getTime() <= lastDay.getTime(); d = addDays(d, 1)) {
      for (let h = 0; h < 24; h++) {
        const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h).getTime()
        const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h + 1).getTime() - 1
        const hh = `${String(h).padStart(2, '0')}:00`
        buckets.push({ start, end, label: hh, title: `${shortDay.format(start)}, ${hh}–${String((h + 1) % 24).padStart(2, '0')}:00`, events: 0, alerts: 0 })
        if (multiDay && h === 0) buckets[buckets.length - 1].label = shortDay.format(start)
      }
    }
    return buckets
  }

  if (period.granularity === 'day') {
    for (let d = startOfDay(first); d.getTime() <= lastDay.getTime(); d = addDays(d, 1)) {
      const start = d.getTime()
      buckets.push({ start, end: endOfDay(d), label: period.mode === 'weekly' ? weekdayDay.format(start) : String(d.getDate()), title: formatDay(start), events: 0, alerts: 0 })
    }
    return buckets
  }

  for (let w = mondayOf(first); w.getTime() <= lastDay.getTime(); w = addDays(w, 7)) {
    const start = w.getTime()
    buckets.push({ start, end: endOfDay(addDays(w, 6)), label: shortDay.format(start), title: `Week of ${formatDay(start)}`, events: 0, alerts: 0 })
  }
  return buckets
}
