import { beforeEach, describe, expect, it } from 'vitest'

import { DEMO_EVENTS } from '@/features/dashboard/data/demo-data'
import { getAlertStatus } from '@/features/dashboard/lib/alert-status'
import { dashboardActions, dashboardStore, selectOpenAlerts, trimEvents } from '@/features/dashboard/store'
import type { ActivityEvent } from '@/features/dashboard/types'
import { investigationActions, investigationStore } from '@/features/investigations/store'

import { alertActions, alertNotesStore } from './store'

// Stores are module singletons; restore pristine snapshots (all updates are immutable).
const dashboardSnapshot = dashboardStore.getState()
const investigationSnapshot = investigationStore.getState()
beforeEach(() => {
  dashboardStore.setState(dashboardSnapshot)
  investigationStore.setState(investigationSnapshot)
  alertNotesStore.setState({ notes: {} })
})

const ev = (id: string) => dashboardStore.getState().events.find((e) => e.id === id) as ActivityEvent
const caseStatus = (id: string) => investigationStore.getState().records[id].status

describe('dashboard alert lifecycle', () => {
  it('acknowledge records the time once', () => {
    dashboardActions.acknowledge('evt-002')
    const first = ev('evt-002')
    expect(first.acknowledged).toBe(true)
    expect(first.acknowledgedAt).toBeTypeOf('number')
    dashboardActions.acknowledge('evt-002')
    expect(ev('evt-002').acknowledgedAt).toBe(first.acknowledgedAt)
  })

  it('resolve closes and acknowledges the alert, and is idempotent', () => {
    dashboardActions.resolve('evt-002')
    const resolved = ev('evt-002')
    expect(getAlertStatus(resolved)).toBe('resolved')
    expect(resolved).toMatchObject({ acknowledged: true, resolved: true })
    expect(resolved.resolvedAt).toBeTypeOf('number')
    dashboardActions.resolve('evt-002')
    expect(ev('evt-002').resolvedAt).toBe(resolved.resolvedAt)
  })

  it('resolved alerts leave the open-alert list used by the bell, Overview and Assistant', () => {
    expect(selectOpenAlerts(dashboardStore.getState().events).map((e) => e.id)).toContain('evt-002')
    dashboardActions.resolve('evt-002')
    expect(selectOpenAlerts(dashboardStore.getState().events).map((e) => e.id)).not.toContain('evt-002')
  })

  it('reopen returns a resolved alert to Active, and ignores alerts that are not resolved', () => {
    dashboardActions.resolve('evt-004')
    dashboardActions.reopen('evt-004')
    expect(getAlertStatus(ev('evt-004'))).toBe('active')
    expect(ev('evt-004')).toMatchObject({ resolved: false, acknowledged: false, resolvedAt: undefined, acknowledgedAt: undefined })
    dashboardActions.reopen('evt-008') // acknowledged, not resolved
    expect(getAlertStatus(ev('evt-008'))).toBe('acknowledged')
  })

  it('only alerts can be resolved', () => {
    dashboardActions.resolve('evt-001')
    expect(ev('evt-001').resolved).toBeUndefined()
  })

  it('trimming keeps every alert and drops the oldest non-alert events first', () => {
    const base = Date.now()
    const events: ActivityEvent[] = Array.from({ length: 70 }, (_, i) => ({
      id: `e${i}`,
      type: i === 60 || i === 65 ? 'alert' : 'detection',
      severity: 'low',
      title: `e${i}`,
      timestamp: base - i * 1000,
    }))
    const trimmed = trimEvents(events)
    expect(trimmed).toHaveLength(60)
    expect(trimmed.filter((e) => e.type === 'alert').map((e) => e.id)).toEqual(['e60', 'e65'])
    expect(trimmed.map((e) => e.id)).toEqual(events.filter((e) => trimmed.includes(e)).map((e) => e.id)) // order kept
    expect(trimEvents(events.slice(0, 10))).toHaveLength(10)
  })

  it('pushEvent never loses an alert while the feed fills up', () => {
    for (let i = 0; i < 80; i++) {
      dashboardActions.pushEvent({ id: `sim-fill-${i}`, type: 'detection', severity: 'low', title: 'x', timestamp: Date.now() + i })
    }
    const ids = dashboardStore.getState().events.map((e) => e.id)
    expect(dashboardStore.getState().events).toHaveLength(60)
    for (const alert of DEMO_EVENTS.filter((e) => e.type === 'alert')) expect(ids).toContain(alert.id)
  })
})

describe('alert actions stay in sync with investigations', () => {
  it('resolving an alert resolves its investigation, reopening reopens it', () => {
    alertActions.acknowledge('evt-002')
    alertActions.resolve('evt-002')
    expect(getAlertStatus(ev('evt-002'))).toBe('resolved')
    expect(caseStatus('INV-2041')).toBe('resolved')
    alertActions.reopen('evt-002')
    expect(getAlertStatus(ev('evt-002'))).toBe('active')
    expect(caseStatus('INV-2041')).toBe('open')
  })

  it('acknowledging an alert acknowledges and logs it on its investigation', () => {
    alertActions.acknowledge('evt-004')
    expect(getAlertStatus(ev('evt-004'))).toBe('acknowledged')
    const log = investigationStore.getState().records['INV-2042'].activity
    expect(log[log.length - 1].text).toMatch(/Acknowledged/)
  })

  it('resolving an investigation resolves its alert; leaving Resolved reopens it', () => {
    investigationActions.setStatus('INV-2041', 'resolved')
    expect(getAlertStatus(ev('evt-002'))).toBe('resolved')
    investigationActions.setStatus('INV-2041', 'under-review')
    // reopened, then acknowledged because the case is being worked on
    expect(getAlertStatus(ev('evt-002'))).toBe('acknowledged')
    investigationActions.setStatus('INV-2041', 'resolved')
    investigationActions.setStatus('INV-2041', 'open')
    expect(getAlertStatus(ev('evt-002'))).toBe('active')
  })

  it('moving an investigation between open states does not resolve its alert', () => {
    investigationActions.setStatus('INV-2042', 'under-review')
    expect(getAlertStatus(ev('evt-004'))).toBe('acknowledged')
  })

  it('works for alerts that have no investigation, without creating one', () => {
    dashboardActions.pushEvent({ id: 'sim-1-1', type: 'alert', severity: 'medium', title: 'Unrecognised face at entry', timestamp: Date.now(), cameraId: 'CAM-01', acknowledged: false })
    const cases = Object.keys(investigationStore.getState().records).length
    alertActions.acknowledge('sim-1-1')
    expect(getAlertStatus(ev('sim-1-1'))).toBe('acknowledged')
    alertActions.resolve('sim-1-1')
    expect(getAlertStatus(ev('sim-1-1'))).toBe('resolved')
    alertActions.reopen('sim-1-1')
    expect(getAlertStatus(ev('sim-1-1'))).toBe('active')
    expect(Object.keys(investigationStore.getState().records)).toHaveLength(cases)
  })
})

describe('alert notes', () => {
  it('adds trimmed notes per alert and ignores blank ones', () => {
    alertActions.addNote('evt-002', '  Called the guard post.  ')
    alertActions.addNote('evt-002', '   ')
    alertActions.addNote('evt-004', 'Patrol informed.')
    const { notes } = alertNotesStore.getState()
    expect(notes['evt-002'].map((n) => n.text)).toEqual(['Called the guard post.'])
    expect(notes['evt-004']).toHaveLength(1)
  })

  it('stores an optional resolution note when resolving', () => {
    alertActions.resolve('evt-004', 'Patrol found a stray dog.')
    expect(alertNotesStore.getState().notes['evt-004'][0].text).toBe('Resolution note: Patrol found a stray dog.')
    alertActions.resolve('evt-008')
    expect(alertNotesStore.getState().notes['evt-008']).toBeUndefined()
  })
})
