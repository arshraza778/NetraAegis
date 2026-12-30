import { beforeEach, describe, expect, it } from 'vitest'

import { alertActions } from '@/features/alerts/store'
import { summarizeAlerts, selectAlerts } from '@/features/alerts/lib/alerts'
import { dashboardStore } from '@/features/dashboard/store'
import { investigationStore } from '@/features/investigations/store'
import { investigationActions } from '@/features/investigations/store'

import { reportFromStores, reportInputFromStores } from './fixture'
import { resolvePeriod, toDay } from './period'
import { buildReport, describeFilters, incidentStatus, scopeQuery } from './report'
import { patchReportParams, readReportParams } from './params'

const dashboardSnapshot = dashboardStore.getState()
const investigationSnapshot = investigationStore.getState()
beforeEach(() => {
  dashboardStore.setState(dashboardSnapshot)
  investigationStore.setState(investigationSnapshot)
})

/** A custom period that spans every record the platform holds. */
function allTime() {
  const { entries } = reportInputFromStores(resolvePeriod({ view: 'daily', date: '', from: '', to: '' }, Date.now()))
  const times = entries.map((e) => e.event.timestamp)
  return resolvePeriod({ view: 'daily', date: '', from: toDay(Math.min(...times)), to: toDay(Math.max(...times)) }, Date.now())
}

describe('report statistics are consistent with the rest of the app', () => {
  it('counts exactly the records Event History and Alerts hold (nothing invented)', () => {
    const period = allTime()
    const input = reportInputFromStores(period)
    const report = buildReport(input)
    const alerts = summarizeAlerts(selectAlerts(input.entries))
    expect(report.stats.events).toBe(input.entries.length)
    expect(report.stats.alerts).toBe(alerts.all)
    expect(report.stats.activeAlerts).toBe(alerts.active)
    expect(report.coverage.total).toBe(input.entries.length)
  })

  it('trend, severity and camera activity add up to the totals', () => {
    const r = reportFromStores(allTime())
    expect(r.trend.reduce((n, b) => n + b.events, 0)).toBe(r.stats.events)
    expect(r.trend.reduce((n, b) => n + b.alerts, 0)).toBe(r.stats.alerts)
    expect(r.severity.reduce((n, s) => n + s.count, 0)).toBe(r.stats.events)
    expect(r.severity.reduce((n, s) => n + s.share, 0)).toBeCloseTo(1, 6)
    // events with no camera (site-wide) are the only ones missing from camera activity
    const withCamera = r.cameraActivity.reduce((n, c) => n + c.events, 0)
    expect(withCamera).toBeLessThanOrEqual(r.stats.events)
    expect(r.stats.events - withCamera).toBe(reportInputFromStores(allTime()).entries.filter((e) => !e.camera).length)
  })

  it('every record is simulated and none is counted as a real observation', () => {
    const r = reportFromStores(allTime())
    expect(r.stats.observed).toBe(0)
    expect(r.stats.simulated).toBe(r.stats.events)
  })

  it('incidents are the alerts plus investigation primary events, each once', () => {
    const r = reportFromStores(allTime())
    expect(r.incidents.map((i) => i.id).sort()).toEqual(['evt-002', 'evt-004', 'evt-006', 'evt-007', 'evt-008', 'evt-009'])
    expect(r.stats.incidents).toBe(6)
    const { records } = investigationStore.getState()
    const resolvedCases = Object.values(records).filter((x) => x.status === 'resolved').length
    expect(r.stats.resolvedIncidents).toBe(resolvedCases) // seed: INV-2045 only
    expect(r.stats.openIncidents + r.stats.inProgressIncidents + r.stats.resolvedIncidents).toBe(6)
  })

  it('follows alert and investigation changes made elsewhere in the app', () => {
    const period = allTime()
    const before = reportFromStores(period).stats
    alertActions.resolve('evt-002') // also resolves INV-2041
    const after = reportFromStores(period).stats
    expect(after.resolvedIncidents).toBe(before.resolvedIncidents + 1)
    expect(after.activeAlerts).toBe(before.activeAlerts - 1)
    expect(after.incidents).toBe(before.incidents)
    investigationActions.setStatus('INV-2042', 'resolved') // resolves alert evt-004 too
    const later = reportFromStores(period).stats
    expect(later.resolvedIncidents).toBe(before.resolvedIncidents + 2)
    expect(later.activeAlerts).toBe(0)
    alertActions.reopen('evt-002')
    expect(reportFromStores(period).stats.resolvedIncidents).toBe(before.resolvedIncidents + 1)
  })
})

describe('periods and filters', () => {
  it('a period with no records shows zeros but keeps reporting what data exists', () => {
    const empty = reportFromStores(resolvePeriod({ view: 'daily', date: '2001-01-01', from: '', to: '' }, Date.now()))
    expect(empty.stats).toMatchObject({ events: 0, alerts: 0, incidents: 0, resolvedIncidents: 0, highSeverity: 0 })
    expect(empty.trend).toHaveLength(24)
    expect(empty.trend.every((b) => b.events === 0)).toBe(true)
    expect(empty.incidents).toEqual([])
    expect(empty.coverage.earliest).toBeDefined()
    expect(empty.severity.every((s) => s.share === 0)).toBe(true)
  })

  it('an inverted range matches nothing', () => {
    const r = reportFromStores(resolvePeriod({ view: 'daily', date: '', from: '2026-12-12', to: '2026-12-01' }, Date.now()))
    expect(r.stats.events).toBe(0)
    expect(r.trend).toEqual([])
  })

  it('daily, weekly and monthly views of the same day nest: day <= week <= month', () => {
    const day = toDay(allTime().end)
    const get = (view: 'daily' | 'weekly' | 'monthly') => reportFromStores(resolvePeriod({ view, date: day, from: '', to: '' }, Date.now())).stats.events
    expect(get('daily')).toBeLessThanOrEqual(get('weekly'))
    expect(get('weekly')).toBeLessThanOrEqual(get('monthly'))
  })

  it('camera, zone and severity filters narrow events, incidents and cameras consistently', () => {
    const period = allTime()
    const all = reportFromStores(period)
    const cam = reportFromStores(period, { camera: 'CAM-06', zone: 'all', severity: 'all' })
    expect(cam.stats.events).toBeGreaterThan(0)
    expect(cam.stats.events).toBeLessThan(all.stats.events)
    expect(cam.cameraActivity.map((c) => c.camera.id)).toEqual(['CAM-06'])
    expect(cam.health.total).toBe(1)
    expect(cam.incidents.every((i) => i.entry.camera?.id === 'CAM-06')).toBe(true)

    const zone = reportFromStores(period, { camera: 'all', zone: 'parking', severity: 'all' })
    expect(zone.cameraActivity.every((c) => c.camera.zone === 'parking')).toBe(true)
    expect(zone.incidents.every((i) => i.entry.zone === 'parking')).toBe(true)

    const high = reportFromStores(period, { camera: 'all', zone: 'all', severity: 'high' })
    expect(high.stats.events).toBe(all.stats.highSeverity)
    expect(high.incidents.every((i) => i.severity === 'high')).toBe(true)
    expect(high.health.total).toBe(all.health.total) // severity does not change which cameras exist

    const none = reportFromStores(period, { camera: 'CAM-06', zone: 'entry', severity: 'all' })
    expect(none.stats.events).toBe(0)
  })
})

describe('camera health', () => {
  it('summarises the existing health records without altering them', () => {
    const h = reportFromStores(allTime()).health
    expect(h.total).toBe(12)
    expect(h.healthy + h.degraded + h.critical).toBe(12)
    expect(h.critical).toBe(1)
    expect(h.offline).toBe(1)
    expect(h.attention.map((a) => a.camera.id)).toContain('CAM-11')
    expect(h.attention[0].camera.id).toBe('CAM-11') // worst first
    expect(h.averageScore).toBeGreaterThan(0)
    expect(h.averageUptime30d).toBeGreaterThan(90)
  })
})

describe('incident reports', () => {
  const report = reportFromStores(allTime())
  const incident = (id: string) => report.incidents.find((i) => i.id === id)!

  it('draws timelines, evidence and links from the investigation records', () => {
    const i = incident('evt-002')
    const inv = reportInputFromStores(allTime()).investigations.find((x) => x.id === 'INV-2041')!
    expect(i.investigation).toMatchObject({ id: 'INV-2041' })
    expect(i.evidence.map((e) => e.id)).toEqual(inv.evidence.map((e) => e.id))
    expect(i.anomaly).toEqual(inv.anomaly)
    for (let k = 1; k < i.timeline.length; k++) expect(i.timeline[k].at).toBeGreaterThanOrEqual(i.timeline[k - 1].at)
    expect(i.timeline.some((t) => t.label === 'Alert raised')).toBe(true)
    expect(i.summary).toContain('Loitering detected')
    expect(i.summary).toContain('CAM-06')
    expect(i.summary).toContain('INV-2041')
    expect(i.source.origin).toBe('simulated')
  })

  it('never lists evidence or AI findings an investigation does not hold', () => {
    const { investigations } = reportInputFromStores(allTime())
    for (const i of report.incidents) {
      const inv = investigations.find((x) => x.id === i.investigation?.id)
      expect(i.evidence.length).toBe(inv?.evidence.length ?? 0)
      expect(i.anomaly).toEqual(inv?.anomaly)
    }
  })

  it('an alert without an investigation says so and has no evidence', () => {
    dashboardStore.setState((s) => ({
      events: [{ id: 'sim-9-1', type: 'alert', severity: 'medium', title: 'Unrecognised face at entry', timestamp: Date.now(), cameraId: 'CAM-01', acknowledged: false }, ...s.events],
    }))
    const r = reportFromStores(allTime())
    const i = r.incidents.find((x) => x.id === 'sim-9-1')!
    expect(i.investigation).toBeUndefined()
    expect(i.evidence).toEqual([])
    expect(i.summary).toContain('No investigation has been opened')
    expect(i.status).toBe('open')
    expect(r.stats.incidents).toBe(7)
  })

  it('records alert lifecycle times in the timeline', () => {
    alertActions.acknowledge('evt-004')
    alertActions.resolve('evt-004')
    const i = reportFromStores(allTime()).incidents.find((x) => x.id === 'evt-004')!
    const labels = i.timeline.map((t) => t.label)
    expect(labels).toContain('Acknowledged')
    expect(labels).toContain('Resolved')
    expect(i.status).toBe('resolved')
    expect(i.summary).toContain('was resolved at')
  })
})

describe('incidentStatus', () => {
  it('takes the furthest progress of the alert and its case', () => {
    expect(incidentStatus('active', 'open')).toBe('open')
    expect(incidentStatus('acknowledged', 'open')).toBe('in-progress')
    expect(incidentStatus('active', 'under-review')).toBe('in-progress')
    expect(incidentStatus('resolved', 'resolved')).toBe('resolved')
    expect(incidentStatus(undefined, 'resolved')).toBe('resolved')
    expect(incidentStatus('acknowledged', undefined)).toBe('in-progress')
  })
})

describe('links, filters text and URL state', () => {
  it('builds Event History / Alerts query values for the report scope', () => {
    const q = scopeQuery(resolvePeriod({ view: 'daily', date: '2026-12-12', from: '', to: '' }, Date.now()), { camera: 'CAM-06', zone: 'all', severity: 'high' })
    expect(q.get('from')).toBe('2026-12-12T00:00')
    expect(q.get('to')).toBe('2026-12-12T23:59')
    expect(q.get('camera')).toBe('CAM-06')
    expect(q.get('severity')).toBe('high')
    expect(q.has('zone')).toBe(false)
  })

  it('describes filters in words', () => {
    const cams = reportInputFromStores(allTime()).cameras
    expect(describeFilters({ camera: 'all', zone: 'all', severity: 'all' }, cams)).toEqual({ camera: 'All cameras', zone: 'All zones', severity: 'All severities' })
    expect(describeFilters({ camera: 'CAM-06', zone: 'parking', severity: 'high' }, cams)).toMatchObject({ camera: 'CAM-06 · Visitor Parking', severity: 'High' })
  })

  it('validates and round-trips URL params', () => {
    expect(readReportParams(new URLSearchParams('view=yearly&date=2026-02-31&camera=CAM-99&zone=x&severity=y&from=bad'))).toMatchObject({
      view: 'daily',
      date: '',
      from: '',
      filters: { camera: 'all', zone: 'all', severity: 'all' },
    })
    const next = patchReportParams(new URLSearchParams(), { view: 'weekly', camera: 'CAM-06', severity: 'high', incidentId: 'evt-002' })
    expect(next.toString()).toBe('view=weekly&camera=CAM-06&severity=high&incident=evt-002')
    expect(readReportParams(next)).toMatchObject({ view: 'weekly', incidentId: 'evt-002', filters: { camera: 'CAM-06', severity: 'high', zone: 'all' } })
  })

  it('choosing a view or date clears a custom range; typing a range keeps it', () => {
    const custom = patchReportParams(new URLSearchParams(), { from: '2026-12-01', to: '2026-12-12' })
    expect(custom.toString()).toBe('from=2026-12-01&to=2026-12-12')
    expect(patchReportParams(custom, { view: 'monthly' }).toString()).toBe('view=monthly')
    expect(patchReportParams(custom, { date: '2026-12-05' }).toString()).toBe('date=2026-12-05')
    expect(patchReportParams(custom, { camera: 'CAM-01' }).get('from')).toBe('2026-12-01')
  })
})
