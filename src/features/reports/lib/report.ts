import { relatedEvents } from '@/features/alerts/lib/alerts'
import { incidentLabel } from '@/features/assistant/lib/incidents'
import type { CameraHealth, HealthLevel } from '@/features/cameras/types'
import { getAlertStatus, type AlertStatus } from '@/features/dashboard/lib/alert-status'
import { SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { Camera, Severity } from '@/features/dashboard/types'
import type { EventLink, HistoryEntry } from '@/features/event-history/types'
import type { Investigation, InvestigationStatus } from '@/features/investigations/types'
import { formatDate, formatTime } from '@/lib/format'

import type {
  CameraActivityRow,
  CameraHealthSummary,
  EvidenceRef,
  IncidentReport,
  IncidentStatus,
  Report,
  ReportFilters,
  ReportPeriod,
  ReportStats,
  SeveritySlice,
  TimelineItem,
} from '../types'
import { makeBuckets } from './period'

export const DEFAULT_REPORT_FILTERS: ReportFilters = { camera: 'all', zone: 'all', severity: 'all' }
export const SEVERITIES: Severity[] = ['high', 'medium', 'low', 'info']

export const INCIDENT_STATUS_LABEL: Record<IncidentStatus, string> = { open: 'Open', 'in-progress': 'In progress', resolved: 'Resolved' }
const CASE_STATUS_LABEL: Record<InvestigationStatus, string> = { open: 'Open', 'under-review': 'Under Review', resolved: 'Resolved' }

const RANK: Record<IncidentStatus, number> = { open: 0, 'in-progress': 1, resolved: 2 }
const BY_RANK: IncidentStatus[] = ['open', 'in-progress', 'resolved']

/**
 * An incident's status is the furthest progress of its alert and its investigation.
 * Alerts and investigations are kept in step by the app, so these normally agree.
 */
export function incidentStatus(alert: AlertStatus | undefined, investigation: InvestigationStatus | undefined): IncidentStatus {
  const fromAlert: IncidentStatus | undefined = alert === undefined ? undefined : alert === 'active' ? 'open' : alert === 'acknowledged' ? 'in-progress' : 'resolved'
  const fromCase: IncidentStatus | undefined = investigation === undefined ? undefined : investigation === 'open' ? 'open' : investigation === 'under-review' ? 'in-progress' : 'resolved'
  return BY_RANK[Math.max(fromAlert ? RANK[fromAlert] : 0, fromCase ? RANK[fromCase] : 0)]
}

export interface ReportInput {
  society: string
  entries: HistoryEntry[]
  investigations: Investigation[]
  links: Map<string, EventLink[]>
  cameras: Camera[]
  getHealth: (cameraId: string) => CameraHealth
  period: ReportPeriod
  filters: ReportFilters
  generatedAt: number
}

/** Whether an entry falls inside the period and passes the camera / zone / severity filters. */
export function inScope(entry: HistoryEntry, period: ReportPeriod, filters: ReportFilters): boolean {
  const t = entry.event.timestamp
  if (period.inverted || t < period.start || t > period.end) return false
  if (filters.camera !== 'all' && entry.camera?.id !== filters.camera) return false
  if (filters.zone !== 'all' && entry.zone !== filters.zone) return false
  if (filters.severity !== 'all' && entry.event.severity !== filters.severity) return false
  return true
}

export const camerasInScope = (cameras: Camera[], filters: ReportFilters) =>
  cameras.filter((c) => (filters.camera === 'all' || c.id === filters.camera) && (filters.zone === 'all' || c.zone === filters.zone))

/* ------------------------------ Incidents ------------------------------- */

const caseSentence = (inv: Investigation) =>
  `Investigation ${inv.id} (“${inv.title}”) is ${CASE_STATUS_LABEL[inv.status]}, with ${inv.evidence.length} evidence item${inv.evidence.length === 1 ? '' : 's'} across ${inv.cameras.length} camera${inv.cameras.length === 1 ? '' : 's'}.`

/** Plain-language summary assembled only from recorded fields. */
export function summarizeIncident(entry: HistoryEntry, status: IncidentStatus, investigation?: Investigation): string {
  const { event, camera, zone } = entry
  const where = camera ? `${camera.name} (${camera.id}${zone ? `, ${ZONE_LABELS[zone]} zone` : ''})` : 'the site (no camera)'
  const parts = [`${event.title} was recorded at ${where} on ${formatDate(event.timestamp)} at ${formatTime(event.timestamp)} with ${SEVERITY_META[event.severity].label.toLowerCase()} severity.`]
  if (event.description) parts.push(/[.!?]$/.test(event.description) ? event.description : `${event.description}.`)
  if (event.type === 'alert') {
    const alert = getAlertStatus(event)
    if (alert === 'resolved') parts.push(event.resolvedAt ? `It was resolved at ${formatTime(event.resolvedAt)}.` : 'It has been resolved.')
    else if (alert === 'acknowledged') parts.push(event.acknowledgedAt ? `It was acknowledged at ${formatTime(event.acknowledgedAt)} and is still open.` : 'It has been acknowledged and is still open.')
    else parts.push('It has not been acknowledged yet.')
  } else {
    parts.push(`Its current status is ${INCIDENT_STATUS_LABEL[status].toLowerCase()}.`)
  }
  parts.push(investigation ? caseSentence(investigation) : 'No investigation has been opened for this incident.')
  return parts.join(' ')
}

const KIND_ORDER: Record<TimelineItem['kind'], number> = { event: 0, lifecycle: 1, case: 2, activity: 3 }

export function buildTimeline(entry: HistoryEntry, investigation?: Investigation): TimelineItem[] {
  const { event } = entry
  const items: TimelineItem[] = []
  if (event.type === 'alert') {
    items.push({ at: event.timestamp, label: 'Alert raised', detail: event.title, kind: 'lifecycle' })
    if (event.acknowledgedAt) items.push({ at: event.acknowledgedAt, label: 'Acknowledged', kind: 'lifecycle' })
    if (event.resolved && event.resolvedAt) items.push({ at: event.resolvedAt, label: 'Resolved', kind: 'lifecycle' })
  } else {
    items.push({ at: event.timestamp, label: 'Event recorded', detail: event.title, kind: 'event' })
  }
  for (const t of investigation?.timeline ?? []) {
    items.push({ at: t.timestamp, label: t.observation, detail: `${t.cameraId}${t.tracked ? ' · appearance track' : ''} · evidence ${t.evidenceId}`, kind: 'case' })
  }
  for (const a of investigation?.activity ?? []) items.push({ at: a.at, label: a.text, kind: 'activity' })
  return items.sort((a, b) => a.at - b.at || KIND_ORDER[a.kind] - KIND_ORDER[b.kind])
}

export const evidenceRefs = (investigation?: Investigation): EvidenceRef[] =>
  (investigation?.evidence ?? []).map((e) => ({ id: e.id, description: e.description, cameraId: e.cameraId, cameraName: e.camera?.name, at: e.timestamp, investigationId: investigation!.id }))

export function buildIncident(entry: HistoryEntry, investigation: Investigation | undefined, allEntries: HistoryEntry[]): IncidentReport {
  const { event } = entry
  const status = incidentStatus(event.type === 'alert' ? getAlertStatus(event) : undefined, investigation?.status)
  return {
    id: event.id,
    label: incidentLabel(event.id),
    title: event.title,
    severity: event.severity,
    status,
    entry,
    source: entry.source,
    summary: summarizeIncident(entry, status, investigation),
    timeline: buildTimeline(entry, investigation),
    evidence: evidenceRefs(investigation),
    investigation: investigation
      ? { id: investigation.id, title: investigation.title, statusLabel: CASE_STATUS_LABEL[investigation.status], evidenceCount: investigation.evidence.length, cameraCount: investigation.cameras.length, summary: investigation.summary }
      : undefined,
    related: relatedEvents(entry, allEntries, investigation, 5),
    anomaly: investigation?.anomaly,
    isAlert: event.type === 'alert',
  }
}

/** Incidents = alerts plus the primary events of investigations, each listed once. Newest first. */
export function incidentEntries(entries: HistoryEntry[], links: Map<string, EventLink[]>): HistoryEntry[] {
  return entries
    .filter((e) => e.event.type === 'alert' || links.get(e.event.id)?.some((l) => l.role === 'primary'))
    .sort((a, b) => b.event.timestamp - a.event.timestamp || a.event.id.localeCompare(b.event.id))
}

/* -------------------------------- Report -------------------------------- */

export function buildReport(input: ReportInput): Report {
  const { entries, investigations, links, period, filters } = input
  const scoped = entries.filter((e) => inScope(e, period, filters))

  // Trend
  const trend = makeBuckets(period)
  for (const { event } of scoped) {
    const bucket = trend.find((b) => event.timestamp >= b.start && event.timestamp <= b.end)
    if (!bucket) continue
    bucket.events += 1
    if (event.type === 'alert') bucket.alerts += 1
  }

  // Severity
  const severity: SeveritySlice[] = SEVERITIES.map((s) => {
    const count = scoped.filter((e) => e.event.severity === s).length
    return { severity: s, count, share: scoped.length ? count / scoped.length : 0 }
  })

  // Cameras
  const cameras = camerasInScope(input.cameras, filters)
  const cameraActivity: CameraActivityRow[] = cameras
    .map((camera) => {
      const mine = scoped.filter((e) => e.camera?.id === camera.id)
      const health = input.getHealth(camera.id)
      return { camera, events: mine.length, alerts: mine.filter((e) => e.event.type === 'alert').length, health: health.level, score: health.score, connected: camera.status !== 'offline' }
    })
    .sort((a, b) => b.events - a.events || a.camera.id.localeCompare(b.camera.id))

  const healths = cameras.map((c) => ({ camera: c, h: input.getHealth(c.id) }))
  const count = (level: HealthLevel) => healths.filter((x) => x.h.level === level).length
  const mean = (values: number[], digits: number) => (values.length ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(digits)) : null)
  const health: CameraHealthSummary = {
    total: cameras.length,
    healthy: count('healthy'),
    degraded: count('degraded'),
    critical: count('critical'),
    offline: cameras.filter((c) => c.status === 'offline').length,
    averageScore: mean(healths.map((x) => x.h.score), 0),
    averageUptime30d: mean(healths.map((x) => x.h.uptime30d), 1),
    attention: healths
      .filter((x) => x.h.level !== 'healthy')
      .sort((a, b) => a.h.score - b.h.score)
      .map((x) => ({ camera: x.camera, level: x.h.level, score: x.h.score, issue: x.h.issues[0] })),
  }

  // Incidents
  const byInvestigation = new Map(investigations.map((i) => [i.id, i]))
  const incidents = incidentEntries(entries, links)
    .filter((e) => inScope(e, period, filters))
    .map((e) => {
      const primary = links.get(e.event.id)?.find((l) => l.role === 'primary')
      return buildIncident(e, primary ? byInvestigation.get(primary.investigationId) : undefined, entries)
    })

  const stats: ReportStats = {
    events: scoped.length,
    alerts: scoped.filter((e) => e.event.type === 'alert').length,
    activeAlerts: scoped.filter((e) => e.event.type === 'alert' && getAlertStatus(e.event) === 'active').length,
    highSeverity: scoped.filter((e) => e.event.severity === 'high').length,
    incidents: incidents.length,
    openIncidents: incidents.filter((i) => i.status === 'open').length,
    inProgressIncidents: incidents.filter((i) => i.status === 'in-progress').length,
    resolvedIncidents: incidents.filter((i) => i.status === 'resolved').length,
    simulated: scoped.filter((e) => e.source.origin === 'simulated').length,
    observed: scoped.filter((e) => e.source.origin === 'observed').length,
  }

  const times = entries.map((e) => e.event.timestamp)
  return {
    society: input.society,
    period,
    filters,
    generatedAt: input.generatedAt,
    coverage: { earliest: times.length ? Math.min(...times) : undefined, latest: times.length ? Math.max(...times) : undefined, total: entries.length },
    stats,
    trend,
    severity,
    cameraActivity,
    health,
    incidents,
  }
}

/** The Event History / Alerts filter values that match this report's scope, for "view in …" links. */
export function scopeQuery(period: ReportPeriod, filters: ReportFilters): URLSearchParams {
  const p = new URLSearchParams()
  const pad = (n: number) => String(n).padStart(2, '0')
  const local = (ts: number) => {
    const d = new Date(ts)
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }
  p.set('from', local(period.start))
  p.set('to', local(period.end))
  if (filters.camera !== 'all') p.set('camera', filters.camera)
  if (filters.zone !== 'all') p.set('zone', filters.zone)
  if (filters.severity !== 'all') p.set('severity', filters.severity)
  return p
}

export const describeFilters = (f: ReportFilters, cameras: Camera[]) => {
  const camera = f.camera === 'all' ? 'All cameras' : `${f.camera}${cameras.find((c) => c.id === f.camera) ? ` · ${cameras.find((c) => c.id === f.camera)!.name}` : ''}`
  return { camera, zone: f.zone === 'all' ? 'All zones' : ZONE_LABELS[f.zone], severity: f.severity === 'all' ? 'All severities' : SEVERITY_META[f.severity].label }
}
