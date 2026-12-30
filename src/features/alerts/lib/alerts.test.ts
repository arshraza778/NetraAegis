import { describe, expect, it } from 'vitest'

import { DEMO_EVENTS } from '@/features/dashboard/data/demo-data'
import { getAlertStatus } from '@/features/dashboard/lib/alert-status'
import type { ActivityEvent } from '@/features/dashboard/types'
import { buildEntries, collectHistoryEvents } from '@/features/event-history/lib/history'

import type { AlertFilters } from '../types'
import {
  alertFacetCounts,
  applyAlertFilters,
  DEFAULT_ALERT_FILTERS,
  hasActiveAlertFilters,
  patchAlertParams,
  readAlertParams,
  relatedEvents,
  selectAlerts,
  statusCounts,
  summarizeAlerts,
} from './alerts'

const f = (patch: Partial<AlertFilters> = {}): AlertFilters => ({ ...DEFAULT_ALERT_FILTERS, ...patch })
const withState = (patch: Record<string, Partial<ActivityEvent>>) =>
  selectAlerts(buildEntries(collectHistoryEvents(DEMO_EVENTS.map((e) => ({ ...e, ...patch[e.id] }))), new Map()))

const alerts = withState({})

describe('getAlertStatus', () => {
  it('derives the lifecycle from the shared event', () => {
    expect(getAlertStatus({})).toBe('active')
    expect(getAlertStatus({ acknowledged: false })).toBe('active')
    expect(getAlertStatus({ acknowledged: true })).toBe('acknowledged')
    expect(getAlertStatus({ acknowledged: true, resolved: true })).toBe('resolved')
    expect(getAlertStatus({ resolved: true })).toBe('resolved')
  })
})

describe('selectAlerts', () => {
  it('is exactly the existing alert events, nothing invented or duplicated', () => {
    const seedAlerts = DEMO_EVENTS.filter((e) => e.type === 'alert').map((e) => e.id).sort()
    expect(alerts.map((a) => a.event.id).sort()).toEqual(seedAlerts)
    expect(new Set(alerts.map((a) => a.event.id)).size).toBe(alerts.length)
    expect(alerts.every((a) => a.source.origin === 'simulated')).toBe(true)
  })
})

describe('views and counts', () => {
  it('splits alerts into Active / Acknowledged / Resolved', () => {
    expect(statusCounts(alerts, f())).toEqual({ all: 3, active: 2, acknowledged: 1, resolved: 0 })
    const resolved = withState({ 'evt-002': { acknowledged: true, resolved: true } })
    expect(statusCounts(resolved, f())).toEqual({ all: 3, active: 1, acknowledged: 1, resolved: 1 })
    expect(applyAlertFilters(resolved, f({ status: 'resolved' })).map((a) => a.event.id)).toEqual(['evt-002'])
    expect(applyAlertFilters(resolved, f({ status: 'active' })).map((a) => a.event.id)).toEqual(['evt-004'])
    expect(applyAlertFilters(resolved, f({ status: 'acknowledged' })).map((a) => a.event.id)).toEqual(['evt-008'])
    expect(applyAlertFilters(resolved, f({ status: 'all' }))).toHaveLength(3)
  })

  it('counts each view given the other filters, ignoring the view itself', () => {
    expect(statusCounts(alerts, f({ severity: 'high', status: 'resolved' }))).toEqual({ all: 1, active: 1, acknowledged: 0, resolved: 0 })
  })

  it('summarises alerts', () => {
    expect(summarizeAlerts(alerts)).toEqual({ all: 3, active: 2, acknowledged: 1, resolved: 0, highActive: 1 })
  })
})

describe('filters', () => {
  it('filters by severity, camera and zone', () => {
    expect(applyAlertFilters(alerts, f({ severity: 'medium' })).map((a) => a.event.id).sort()).toEqual(['evt-004', 'evt-008'])
    expect(applyAlertFilters(alerts, f({ camera: 'CAM-06' })).map((a) => a.event.id)).toEqual(['evt-002'])
    expect(applyAlertFilters(alerts, f({ zone: 'entry' })).map((a) => a.event.id)).toEqual(['evt-008'])
    expect(applyAlertFilters(alerts, f({ zone: 'perimeter', severity: 'high' }))).toHaveLength(0)
  })

  it('filters by date range (inclusive) and search text', () => {
    const t = alerts.find((a) => a.event.id === 'evt-002')!.event.timestamp
    const stamp = (ms: number) => {
      const d = new Date(ms)
      const p = (n: number) => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
    }
    expect(applyAlertFilters(alerts, f({ from: stamp(t), to: stamp(t) })).map((a) => a.event.id)).toContain('evt-002')
    expect(applyAlertFilters(alerts, f({ to: '2000-01-01' }))).toHaveLength(0)
    expect(applyAlertFilters(alerts, f({ query: 'tailgating' })).map((a) => a.event.id)).toEqual(['evt-008'])
    expect(applyAlertFilters(alerts, f({ query: 'cam-12 perimeter' })).map((a) => a.event.id)).toEqual(['evt-004'])
  })

  it('sorts newest, oldest or by severity', () => {
    const ids = (sort: AlertFilters['sort']) => applyAlertFilters(alerts, f({ sort })).map((a) => a.event.id)
    expect(ids('newest')).toEqual(['evt-002', 'evt-004', 'evt-008'])
    expect(ids('oldest')).toEqual(['evt-008', 'evt-004', 'evt-002'])
    expect(ids('severity')[0]).toBe('evt-002')
  })

  it('computes faceted counts and detects active filters (view and sort do not count)', () => {
    const counts = alertFacetCounts(alerts, f({ severity: 'high' }), 'severity')
    expect(counts).toMatchObject({ all: 3, high: 1, medium: 2 })
    expect(hasActiveAlertFilters(f({ status: 'resolved', sort: 'oldest' }))).toBe(false)
    expect(hasActiveAlertFilters(f({ zone: 'entry' }))).toBe(true)
  })
})

describe('URL state', () => {
  it('validates and round-trips', () => {
    expect(readAlertParams(new URLSearchParams('status=bogus&severity=x&camera=CAM-99&sort=zzz')).filters).toEqual(DEFAULT_ALERT_FILTERS)
    const next = patchAlertParams(new URLSearchParams(), { status: 'resolved', severity: 'high', camera: 'CAM-06', alertId: 'evt-002' })
    expect(next.toString()).toBe('camera=CAM-06&severity=high&status=resolved&alert=evt-002')
    const read = readAlertParams(next)
    expect(read.filters).toMatchObject({ status: 'resolved', severity: 'high', camera: 'CAM-06' })
    expect(read.alertId).toBe('evt-002')
    const cleared = patchAlertParams(next, { status: 'all', alertId: null })
    expect(cleared.has('status')).toBe(false)
    expect(cleared.has('alert')).toBe(false)
  })
})

describe('relatedEvents', () => {
  const all = buildEntries(collectHistoryEvents(DEMO_EVENTS), new Map())
  const target = all.find((e) => e.event.id === 'evt-004') as (typeof all)[number]

  it('lists investigation events first, once each, never the alert itself', () => {
    const related = relatedEvents(target, all, {
      relatedEvents: [{ event: { id: 'evt-007' }, relation: 'Rear Gate camera offline' }],
      timeline: [{ eventId: 'evt-004' }, { eventId: 'evt-007' }, { eventId: 'does-not-exist' }, {}],
    })
    expect(related[0]).toMatchObject({ note: 'Rear Gate camera offline' })
    expect(related[0].entry.event.id).toBe('evt-007')
    const ids = related.map((r) => r.entry.event.id)
    expect(ids).not.toContain('evt-004')
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('falls back to nearby events on the same camera, nearest first', () => {
    const related = relatedEvents(target, all)
    expect(related.length).toBeGreaterThan(0)
    expect(related.every((r) => r.entry.camera?.id === 'CAM-12' && r.note.startsWith('Same camera'))).toBe(true)
    expect(relatedEvents(target, all, undefined, 1)).toHaveLength(1)
  })
})
