import { applyFilters, DEFAULT_FILTERS, facetValue, nearbyEntries } from '@/features/event-history/lib/history'
import type { HistoryEntry } from '@/features/event-history/types'
import { ALERT_STATUSES, getAlertStatus } from '@/features/dashboard/lib/alert-status'
import { SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import type { CameraZone, Severity } from '@/features/dashboard/types'

import type { AlertCounts, AlertFilters, AlertSort, AlertView } from '../types'

export const DEFAULT_ALERT_FILTERS: AlertFilters = {
  query: '',
  from: '',
  to: '',
  camera: 'all',
  zone: 'all',
  severity: 'all',
  status: 'all',
  sort: 'newest',
}

/** Alerts are the existing `alert` events. Nothing is copied or created here. */
export const selectAlerts = (entries: HistoryEntry[]) => entries.filter((e) => e.event.type === 'alert')

const SEVERITY_RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2, info: 3 }

/** Filters + status view + sort. Reuses the Event History matcher for search, date range, camera, zone and severity. */
export function applyAlertFilters(alerts: HistoryEntry[], f: AlertFilters): HistoryEntry[] {
  const matched = applyFilters(alerts, {
    ...DEFAULT_FILTERS,
    query: f.query,
    from: f.from,
    to: f.to,
    camera: f.camera,
    zone: f.zone,
    severity: f.severity,
    order: f.sort === 'oldest' ? 'oldest' : 'newest',
  })
  const byStatus = f.status === 'all' ? matched : matched.filter((e) => getAlertStatus(e.event) === f.status)
  if (f.sort !== 'severity') return byStatus
  return [...byStatus].sort((a, b) => SEVERITY_RANK[a.event.severity] - SEVERITY_RANK[b.event.severity] || b.event.timestamp - a.event.timestamp)
}

/** Count of each view given every other filter (the view itself is ignored). */
export function statusCounts(alerts: HistoryEntry[], f: AlertFilters): AlertCounts {
  const counts: AlertCounts = { all: 0, active: 0, acknowledged: 0, resolved: 0 }
  for (const entry of applyAlertFilters(alerts, { ...f, status: 'all' })) {
    counts.all += 1
    counts[getAlertStatus(entry.event)] += 1
  }
  return counts
}

export type AlertFacet = 'camera' | 'zone' | 'severity'

/** How many alerts each value of one filter would show, given all the other filters. */
export function alertFacetCounts(alerts: HistoryEntry[], f: AlertFilters, key: AlertFacet): Record<string, number> {
  const counts: Record<string, number> = {}
  const relaxed = applyAlertFilters(alerts, { ...f, [key]: 'all' })
  for (const entry of relaxed) {
    const value = facetValue(entry, key)
    counts[value] = (counts[value] ?? 0) + 1
  }
  counts.all = relaxed.length
  return counts
}

/** Filters other than the view and sort (those are not "cleared"). */
export const hasActiveAlertFilters = (f: AlertFilters) =>
  (['query', 'from', 'to', 'camera', 'zone', 'severity'] as const).some((key) => f[key] !== DEFAULT_ALERT_FILTERS[key])

export function summarizeAlerts(alerts: HistoryEntry[]) {
  const counts: AlertCounts = { all: alerts.length, active: 0, acknowledged: 0, resolved: 0 }
  let highActive = 0
  for (const { event } of alerts) {
    const status = getAlertStatus(event)
    counts[status] += 1
    if (status === 'active' && event.severity === 'high') highActive += 1
  }
  return { ...counts, highActive }
}

/* ------------------------------ URL state ------------------------------- */

const ZONES = Object.keys(ZONE_LABELS) as CameraZone[]
const SEVERITIES = Object.keys(SEVERITY_META) as Severity[]
const DATE_RE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/
const pick = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback

export interface AlertParams {
  filters: AlertFilters
  /** Alert open in the detail panel */
  alertId: string | null
}

export function readAlertParams(params: URLSearchParams): AlertParams {
  const camera = params.get('camera')
  return {
    filters: {
      query: params.get('q') ?? '',
      from: DATE_RE.test(params.get('from') ?? '') ? (params.get('from') as string) : '',
      to: DATE_RE.test(params.get('to') ?? '') ? (params.get('to') as string) : '',
      camera: camera !== null && DEMO_CAMERAS.some((c) => c.id === camera) ? camera : 'all',
      zone: pick(params.get('zone'), ZONES, 'all' as const),
      severity: pick(params.get('severity'), SEVERITIES, 'all' as const),
      status: pick<AlertView>(params.get('status'), [...ALERT_STATUSES], 'all'),
      sort: pick<AlertSort>(params.get('sort'), ['oldest', 'severity'], 'newest'),
    },
    alertId: params.get('alert') || null,
  }
}

const PARAM_NAMES: Record<keyof AlertFilters, string> = {
  query: 'q',
  from: 'from',
  to: 'to',
  camera: 'camera',
  zone: 'zone',
  severity: 'severity',
  status: 'status',
  sort: 'sort',
}

export type AlertParamsPatch = Partial<AlertFilters> & { alertId?: string | null }

/** New URL params with `patch` applied; default values are omitted. */
export function patchAlertParams(prev: URLSearchParams, patch: AlertParamsPatch): URLSearchParams {
  const next = new URLSearchParams(prev)
  for (const key of Object.keys(PARAM_NAMES) as (keyof AlertFilters)[]) {
    const value = patch[key]
    if (value === undefined) continue
    if (value === DEFAULT_ALERT_FILTERS[key]) next.delete(PARAM_NAMES[key])
    else next.set(PARAM_NAMES[key], value)
  }
  if (patch.alertId !== undefined) {
    if (patch.alertId) next.set('alert', patch.alertId)
    else next.delete('alert')
  }
  return next
}

/* --------------------------- Related events ----------------------------- */

export interface RelatedEvent {
  entry: HistoryEntry
  /** Why it is listed */
  note: string
}

/** The parts of an investigation that relating events needs. */
export interface RelatableInvestigation {
  relatedEvents: { event: { id: string }; relation: string }[]
  timeline: { eventId?: string }[]
}

/**
 * Events related to an alert, strongest first: those its investigation names,
 * those in the investigation's timeline, then other events on the same camera
 * within 30 minutes. Existing records only; each event is listed once.
 */
export function relatedEvents(target: HistoryEntry, entries: HistoryEntry[], investigation?: RelatableInvestigation, limit = 8): RelatedEvent[] {
  const byId = new Map(entries.map((e) => [e.event.id, e]))
  const out: RelatedEvent[] = []
  const seen = new Set([target.event.id])
  const add = (entry: HistoryEntry | undefined, note: string) => {
    if (!entry || seen.has(entry.event.id)) return
    seen.add(entry.event.id)
    out.push({ entry, note })
  }
  for (const r of investigation?.relatedEvents ?? []) add(byId.get(r.event.id), r.relation)
  for (const t of investigation?.timeline ?? []) if (t.eventId) add(byId.get(t.eventId), 'In the investigation timeline')
  for (const n of nearbyEntries(entries, target, 30, limit)) {
    const minutes = Math.round(Math.abs(n.event.timestamp - target.event.timestamp) / 60_000)
    const when = minutes === 0 ? 'at the same time' : `${minutes} min ${n.event.timestamp < target.event.timestamp ? 'before' : 'after'}`
    add(n, `Same camera, ${when}`)
  }
  return out.slice(0, limit)
}
