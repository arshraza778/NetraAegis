import type { HealthLevel } from '@/features/cameras/types'
import type { Camera, CameraZone, Severity } from '@/features/dashboard/types'
import type { RelatedEvent } from '@/features/alerts/lib/alerts'
import type { EventSource, HistoryEntry } from '@/features/event-history/types'

export type ReportView = 'daily' | 'weekly' | 'monthly'
export type Granularity = 'hour' | 'day' | 'week'

export interface ReportFilters {
  /** `all` or a camera ID */
  camera: string
  zone: CameraZone | 'all'
  severity: Severity | 'all'
}

export interface ReportParams {
  view: ReportView
  /** Any day inside the period, `YYYY-MM-DD`; empty = today */
  date: string
  /** Custom range (both `YYYY-MM-DD`); when set it replaces the view's period */
  from: string
  to: string
  filters: ReportFilters
  /** Incident report that is expanded */
  incidentId: string | null
}

export interface ReportPeriod {
  mode: ReportView | 'custom'
  /** Inclusive, local time */
  start: number
  end: number
  granularity: Granularity
  label: string
  /** Calendar days covered */
  days: number
  /** Custom range whose start is after its end: matches nothing */
  inverted: boolean
  /** Custom range longer than one year, shortened */
  clamped: boolean
}

export interface TrendBucket {
  start: number
  end: number
  /** Short axis label */
  label: string
  /** Full description for tooltips */
  title: string
  events: number
  alerts: number
}

export interface SeveritySlice {
  severity: Severity
  count: number
  /** 0–1 share of all events in scope */
  share: number
}

export interface CameraActivityRow {
  camera: Camera
  events: number
  alerts: number
  health: HealthLevel
  score: number
  connected: boolean
}

export interface CameraHealthSummary {
  total: number
  healthy: number
  degraded: number
  critical: number
  offline: number
  averageScore: number | null
  averageUptime30d: number | null
  /** Cameras that are not healthy, worst first */
  attention: { camera: Camera; level: HealthLevel; score: number; issue?: string }[]
}

export type IncidentStatus = 'open' | 'in-progress' | 'resolved'

export interface TimelineItem {
  at: number
  label: string
  detail?: string
  kind: 'event' | 'lifecycle' | 'case' | 'activity'
}

export interface EvidenceRef {
  id: string
  description: string
  cameraId: string
  cameraName?: string
  at: number
  investigationId: string
}

export interface IncidentReport {
  /** The incident's event ID (an alert, or an investigation's primary event) */
  id: string
  label: string
  title: string
  severity: Severity
  status: IncidentStatus
  entry: HistoryEntry
  source: EventSource
  /** Assembled from recorded fields only */
  summary: string
  timeline: TimelineItem[]
  evidence: EvidenceRef[]
  investigation?: { id: string; title: string; statusLabel: string; evidenceCount: number; cameraCount: number; summary: string }
  related: RelatedEvent[]
  anomaly?: { title: string; detail: string; confidence: number }
  isAlert: boolean
}

export interface ReportStats {
  events: number
  alerts: number
  activeAlerts: number
  highSeverity: number
  incidents: number
  openIncidents: number
  inProgressIncidents: number
  resolvedIncidents: number
  simulated: number
  observed: number
}

export interface Report {
  society: string
  period: ReportPeriod
  filters: ReportFilters
  generatedAt: number
  /** What the platform actually holds, regardless of the period chosen */
  coverage: { earliest: number | undefined; latest: number | undefined; total: number }
  stats: ReportStats
  trend: TrendBucket[]
  severity: SeveritySlice[]
  cameraActivity: CameraActivityRow[]
  health: CameraHealthSummary
  incidents: IncidentReport[]
}
