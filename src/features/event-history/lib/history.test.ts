import { describe, expect, it } from 'vitest'

import { getCameraHistory } from '@/features/cameras/data/camera-timeline'
import { DEMO_CAMERAS, DEMO_EVENTS } from '@/features/dashboard/data/demo-data'
import type { ActivityEvent } from '@/features/dashboard/types'

import type { HistoryEntry, HistoryFilters, LinkableInvestigation } from '../types'
import {
  applyFilters,
  buildEntries,
  classifyEvent,
  collectHistoryEvents,
  DEFAULT_FILTERS,
  evidenceForEvent,
  facetCounts,
  groupByDay,
  hasActiveFilters,
  isRangeInverted,
  linkInvestigations,
  nearbyEntries,
  paginate,
  parseBoundary,
  patchParams,
  readParams,
  summarize,
} from './history'

const filters = (patch: Partial<HistoryFilters> = {}): HistoryFilters => ({ ...DEFAULT_FILTERS, ...patch })
const history = () => buildEntries(collectHistoryEvents(DEMO_EVENTS), new Map())
const ev = (id: string, patch: Partial<ActivityEvent> = {}): ActivityEvent => ({ id, type: 'detection', severity: 'low', title: id, timestamp: 1_000_000, ...patch })

describe('collectHistoryEvents', () => {
  const all = collectHistoryEvents(DEMO_EVENTS)

  it('lists every event exactly once, newest first', () => {
    expect(new Set(all.map((e) => e.id)).size).toBe(all.length)
    for (let i = 1; i < all.length; i++) expect(all[i - 1].timestamp).toBeGreaterThanOrEqual(all[i].timestamp)
  })

  it('reuses the shared seed events and every camera history record', () => {
    const ids = new Set(all.map((e) => e.id))
    for (const e of DEMO_EVENTS) expect(ids.has(e.id)).toBe(true)
    const camera = DEMO_CAMERAS[0]
    for (const e of getCameraHistory(camera)) expect(ids.has(e.id)).toBe(true)
  })

  it('does not invent events: every record comes from an existing source', () => {
    const known = new Set([...DEMO_EVENTS, ...DEMO_CAMERAS.flatMap((c) => getCameraHistory(c))].map((e) => e.id))
    for (const e of all) expect(known.has(e.id)).toBe(true)
  })

  it('lists the CAM-11 outage once: the shared "Camera offline" event wins over the history restatement', () => {
    const outage = all.filter((e) => e.cameraId === 'CAM-11' && e.type === 'system' && /offline|signal lost/i.test(e.title))
    expect(outage.map((e) => e.id)).toEqual(['evt-007'])
  })

  it('prefers the live copy of an event (current acknowledgement state)', () => {
    const live = DEMO_EVENTS.map((e) => (e.id === 'evt-002' ? { ...e, acknowledged: true } : e))
    expect(collectHistoryEvents(live).find((e) => e.id === 'evt-002')?.acknowledged).toBe(true)
  })

  it('includes live simulated events', () => {
    const sim = ev('sim-1-1', { cameraId: 'CAM-03', timestamp: Date.now() + 1000 })
    expect(collectHistoryEvents([sim, ...DEMO_EVENTS])[0].id).toBe('sim-1-1')
  })
})

describe('classifyEvent', () => {
  it('labels every known demo source as simulated', () => {
    expect(classifyEvent(ev('sim-1-2')).kind).toBe('live-simulation')
    expect(classifyEvent(ev('evt-004')).kind).toBe('demo-seed')
    expect(classifyEvent(ev('CAM-03-hist-2')).kind).toBe('camera-history')
    expect(classifyEvent(ev('anything-else')).origin).toBe('simulated')
  })

  it('treats no event as a real observation unless a real source says so', () => {
    expect(history().every((e) => e.source.origin === 'simulated')).toBe(true)
    const real = classifyEvent(ev('feed-9'), (e) => e.id === 'feed-9')
    expect(real.origin).toBe('observed')
    expect(real.label).toBe('Real observation')
  })
})

describe('applyFilters', () => {
  const entries = history()

  it('returns everything with default filters, newest first', () => {
    const result = applyFilters(entries, filters())
    expect(result).toHaveLength(entries.length)
    expect(result[0].event.timestamp).toBeGreaterThanOrEqual(result[result.length - 1].event.timestamp)
  })

  it('supports oldest-first order', () => {
    const result = applyFilters(entries, filters({ order: 'oldest' }))
    expect(result[0].event.timestamp).toBeLessThanOrEqual(result[result.length - 1].event.timestamp)
  })

  it('filters by camera, including events with no camera', () => {
    expect(applyFilters(entries, filters({ camera: 'CAM-06' })).every((e) => e.camera?.id === 'CAM-06')).toBe(true)
    const none = applyFilters(entries, filters({ camera: 'none' }))
    expect(none.length).toBeGreaterThan(0)
    expect(none.every((e) => !e.camera)).toBe(true)
  })

  it('filters by zone, type and severity together', () => {
    const result = applyFilters(entries, filters({ zone: 'parking', type: 'alert', severity: 'high' }))
    expect(result.map((e) => e.event.id)).toEqual(['evt-002'])
  })

  it('filters by source', () => {
    expect(applyFilters(entries, filters({ source: 'observed' }))).toHaveLength(0)
    expect(applyFilters(entries, filters({ source: 'simulated' }))).toHaveLength(entries.length)
  })

  it('searches title, camera and id with all terms required', () => {
    expect(applyFilters(entries, filters({ query: 'loitering' })).map((e) => e.event.id)).toContain('evt-002')
    expect(applyFilters(entries, filters({ query: 'visitor parking loitering' })).map((e) => e.event.id)).toEqual(['evt-002'])
    expect(applyFilters(entries, filters({ query: 'EVT-007' })).map((e) => e.event.id)).toEqual(['evt-007'])
    expect(applyFilters(entries, filters({ query: 'zzzz-no-match' }))).toHaveLength(0)
  })

  it('searches linked investigation IDs', () => {
    const links = linkInvestigations([{ id: 'INV-9', title: 'Case', primaryEvent: { id: 'evt-002' }, relatedEvents: [], timeline: [] }])
    const linked = buildEntries(collectHistoryEvents(DEMO_EVENTS), links)
    expect(applyFilters(linked, filters({ query: 'inv-9' })).map((e) => e.event.id)).toEqual(['evt-002'])
  })

  it('applies an inclusive date-time range', () => {
    const e1 = ev('a', { timestamp: new Date(2026, 11, 12, 10, 0, 30).getTime() })
    const e2 = ev('b', { timestamp: new Date(2026, 11, 12, 10, 1, 0).getTime() })
    const e3 = ev('c', { timestamp: new Date(2026, 11, 13, 9, 0, 0).getTime() })
    const list = buildEntries([e1, e2, e3], new Map())
    // "to" includes the whole minute it names
    expect(applyFilters(list, filters({ from: '2026-12-12T10:00', to: '2026-12-12T10:00' })).map((e) => e.event.id)).toEqual(['a'])
    // a bare date covers the whole day
    expect(applyFilters(list, filters({ from: '2026-12-12', to: '2026-12-12' })).map((e) => e.event.id).sort()).toEqual(['a', 'b'])
    expect(applyFilters(list, filters({ from: '2026-12-13' })).map((e) => e.event.id)).toEqual(['c'])
    expect(applyFilters(list, filters({ to: '2026-12-11' }))).toHaveLength(0)
  })

  it('ignores malformed dates and detects an inverted range', () => {
    expect(parseBoundary('not-a-date', 'start')).toBeUndefined()
    expect(applyFilters(entries, filters({ from: 'garbage' }))).toHaveLength(entries.length)
    expect(isRangeInverted({ from: '2026-12-13', to: '2026-12-12' })).toBe(true)
    expect(isRangeInverted({ from: '2026-12-12', to: '2026-12-12' })).toBe(false)
    expect(applyFilters(entries, filters({ from: '2999-01-02', to: '2999-01-01' }))).toHaveLength(0)
  })

  it('does not mutate its input', () => {
    const copy = [...entries]
    applyFilters(entries, filters({ order: 'oldest' }))
    expect(entries).toEqual(copy)
  })
})

describe('facetCounts', () => {
  const entries = history()

  it('counts each value given the other filters, ignoring its own', () => {
    const counts = facetCounts(entries, filters({ severity: 'high', type: 'alert' }), 'severity')
    expect(counts.all).toBe(applyFilters(entries, filters({ type: 'alert' })).length)
    expect(counts.high).toBe(1)
  })

  it('counts source values', () => {
    const counts = facetCounts(entries, filters(), 'source')
    expect(counts.simulated).toBe(entries.length)
    expect(counts.observed).toBeUndefined()
  })
})

describe('summarize and hasActiveFilters', () => {
  it('counts alerts, unacknowledged alerts, high severity and sources', () => {
    const s = summarize(history().filter((e) => DEMO_EVENTS.some((d) => d.id === e.event.id)))
    expect(s.total).toBe(DEMO_EVENTS.length)
    expect(s.alerts).toBe(3)
    expect(s.unacknowledgedAlerts).toBe(2)
    expect(s.highSeverity).toBe(1)
    expect(s.simulated).toBe(DEMO_EVENTS.length)
    expect(s.observed).toBe(0)
  })

  it('treats order as a display choice, not a filter', () => {
    expect(hasActiveFilters(filters({ order: 'oldest' }))).toBe(false)
    expect(hasActiveFilters(filters({ zone: 'entry' }))).toBe(true)
  })
})

describe('paginate', () => {
  const items = Array.from({ length: 53 }, (_, i) => i)

  it('slices pages and reports ranges', () => {
    const p = paginate(items, 2, 25)
    expect(p.items[0]).toBe(25)
    expect(p).toMatchObject({ page: 2, pageCount: 3, total: 53, from: 26, to: 50 })
    expect(paginate(items, 3, 25)).toMatchObject({ from: 51, to: 53 })
  })

  it('clamps out-of-range pages and handles empty lists', () => {
    expect(paginate(items, 99, 25).page).toBe(3)
    expect(paginate(items, 0, 25).page).toBe(1)
    expect(paginate([], 1, 25)).toMatchObject({ page: 1, pageCount: 1, total: 0, from: 0, to: 0 })
  })
})

describe('groupByDay', () => {
  it('groups consecutive entries by local day and keeps order', () => {
    const list = buildEntries(
      [
        ev('a', { timestamp: new Date(2026, 11, 12, 0, 30).getTime() }),
        ev('b', { timestamp: new Date(2026, 11, 11, 23, 30).getTime() }),
        ev('c', { timestamp: new Date(2026, 11, 11, 8, 0).getTime() }),
      ],
      new Map(),
    )
    const groups = groupByDay(list)
    expect(groups.map((g) => g.entries.map((e) => e.event.id))).toEqual([['a'], ['b', 'c']])
  })
})

describe('nearbyEntries', () => {
  it('returns other events on the same camera within the window, nearest first', () => {
    const t = 10_000_000
    const list = buildEntries(
      [
        ev('x', { cameraId: 'CAM-01', timestamp: t }),
        ev('near', { cameraId: 'CAM-01', timestamp: t + 60_000 }),
        ev('far', { cameraId: 'CAM-01', timestamp: t + 20 * 60_000 }),
        ev('outside', { cameraId: 'CAM-01', timestamp: t + 90 * 60_000 }),
        ev('other-cam', { cameraId: 'CAM-02', timestamp: t }),
      ],
      new Map(),
    )
    const target = list.find((e) => e.event.id === 'x') as HistoryEntry
    expect(nearbyEntries(list, target).map((e) => e.event.id)).toEqual(['near', 'far'])
  })

  it('returns nothing for events without a camera', () => {
    const list = buildEntries([ev('site', { timestamp: 1 })], new Map())
    expect(nearbyEntries(list, list[0])).toEqual([])
  })
})

describe('linkInvestigations and evidenceForEvent', () => {
  const invs: LinkableInvestigation[] = [
    { id: 'INV-1', title: 'One', primaryEvent: { id: 'e1' }, relatedEvents: [{ event: { id: 'e2' }, relation: 'context' }], timeline: [{ eventId: 'e1' }, { eventId: 'e3' }, {}] },
    { id: 'INV-2', title: 'Two', primaryEvent: { id: 'e2' }, relatedEvents: [], timeline: [] },
  ]

  it('ranks primary links above observation and related links', () => {
    const links = linkInvestigations(invs)
    expect(links.get('e1')).toEqual([{ investigationId: 'INV-1', title: 'One', role: 'primary' }])
    expect(links.get('e2')?.map((l) => [l.investigationId, l.role])).toEqual([['INV-2', 'primary'], ['INV-1', 'related']])
    expect(links.get('e3')?.[0].role).toBe('observation')
    expect(links.get('missing')).toBeUndefined()
  })

  it('records how an entry is linked, so context-only events are not presented as case events', () => {
    const links = linkInvestigations([{ id: 'INV-7', title: 'Case', primaryEvent: { id: 'evt-002' }, relatedEvents: [{ event: { id: 'evt-003' }, relation: 'context' }], timeline: [] }])
    const entries = buildEntries(collectHistoryEvents(DEMO_EVENTS), links)
    const role = (id: string) => entries.find((e) => e.event.id === id)?.investigationRole
    expect(role('evt-002')).toBe('primary')
    expect(role('evt-003')).toBe('related')
    expect(role('evt-001')).toBeUndefined()
  })

  it('finds the evidence an investigation holds for an event', () => {
    const found = evidenceForEvent('e1', [{ id: 'INV-1', timeline: [{ eventId: 'e1', evidenceId: 'EV-1' }, { evidenceId: 'EV-2' }], evidence: [{ id: 'EV-1' }, { id: 'EV-2' }] }])
    expect(found).toEqual([{ investigationId: 'INV-1', items: [{ id: 'EV-1' }], totalInCase: 2 }])
    expect(evidenceForEvent('nope', [])).toEqual([])
  })
})

describe('URL state', () => {
  it('falls back to defaults for missing or invalid values', () => {
    const p = readParams(new URLSearchParams('severity=bogus&zone=x&camera=CAM-99&page=-3&size=7&view=weird&from=junk'))
    expect(p.filters).toEqual(DEFAULT_FILTERS)
    expect(p).toMatchObject({ view: 'timeline', page: 1, size: 25, eventId: null })
  })

  it('reads valid values', () => {
    const p = readParams(new URLSearchParams('q=gate&camera=CAM-02&zone=entry&type=access&severity=info&source=simulated&order=oldest&view=table&page=3&size=50&event=evt-004&from=2026-12-12T09:30'))
    expect(p.filters).toMatchObject({ query: 'gate', camera: 'CAM-02', zone: 'entry', type: 'access', severity: 'info', source: 'simulated', order: 'oldest', from: '2026-12-12T09:30' })
    expect(p).toMatchObject({ view: 'table', page: 3, size: 50, eventId: 'evt-004' })
  })

  it('round-trips through patchParams and omits defaults', () => {
    const next = patchParams(new URLSearchParams(), { camera: 'CAM-05', severity: 'high', view: 'table' })
    expect(next.toString()).toBe('camera=CAM-05&severity=high&view=table')
    expect(readParams(next).filters).toMatchObject({ camera: 'CAM-05', severity: 'high' })
    expect(patchParams(next, { camera: 'all' }).has('camera')).toBe(false)
  })

  it('returns to page 1 when a filter or page size changes, unless a page is given', () => {
    const base = new URLSearchParams('page=4&camera=CAM-01')
    expect(patchParams(base, { zone: 'lobby' }).has('page')).toBe(false)
    expect(patchParams(base, { size: 50 }).has('page')).toBe(false)
    expect(patchParams(base, { view: 'table' }).get('page')).toBe('4')
    expect(patchParams(base, { page: 5 }).get('page')).toBe('5')
  })

  it('opens and closes the detail view without touching filters', () => {
    const open = patchParams(new URLSearchParams('page=2&zone=entry'), { eventId: 'evt-002' })
    expect(open.get('event')).toBe('evt-002')
    expect(open.get('page')).toBe('2')
    expect(patchParams(open, { eventId: null }).has('event')).toBe(false)
  })
})
