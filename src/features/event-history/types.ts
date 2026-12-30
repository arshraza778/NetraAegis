import type { Camera, ActivityEvent, CameraZone, EventType, Severity } from '@/features/dashboard/types'

/** Whether an event came from a real camera feed or from the platform's demo simulation. */
export type EventOrigin = 'simulated' | 'observed'

export type SourceKind = 'live-simulation' | 'demo-seed' | 'camera-history' | 'other-simulated' | 'camera-feed'

export interface EventSource {
  origin: EventOrigin
  kind: SourceKind
  /** Short label, e.g. "Simulated" */
  label: string
  /** One-line explanation shown in tooltips and the detail view */
  detail: string
}

export type SourceFilter = 'all' | EventOrigin
export type OrderFilter = 'newest' | 'oldest'
export type HistoryView = 'timeline' | 'table'
export type FacetKey = 'camera' | 'zone' | 'type' | 'severity' | 'source'

export interface HistoryFilters {
  query: string
  /** Local date or date-time: `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm`. Empty = unbounded. */
  from: string
  to: string
  /** `all`, `none` (events with no camera) or a camera ID */
  camera: string
  zone: CameraZone | 'all'
  type: EventType | 'all'
  severity: Severity | 'all'
  source: SourceFilter
  order: OrderFilter
}

export interface HistoryParams {
  filters: HistoryFilters
  view: HistoryView
  page: number
  size: number
  /** Event open in the detail view */
  eventId: string | null
}

/** One row of the history: a shared event plus everything derived from other shared records. */
export interface HistoryEntry {
  event: ActivityEvent
  camera: Camera | undefined
  zone: CameraZone | undefined
  source: EventSource
  /** Main investigation for this event (primary > observation > related), if any */
  investigationId: string | undefined
  /** How that investigation references the event: its trigger, part of its timeline, or context only */
  investigationRole: EventLink['role'] | undefined
}

export interface EventLink {
  investigationId: string
  title: string
  role: 'primary' | 'observation' | 'related'
  note?: string
}

/** The parts of an Investigation that event linking needs. */
export interface LinkableInvestigation {
  id: string
  title: string
  primaryEvent?: { id: string }
  relatedEvents: { event: { id: string }; relation: string }[]
  timeline: { eventId?: string }[]
}

export interface HistorySummary {
  total: number
  alerts: number
  unacknowledgedAlerts: number
  highSeverity: number
  simulated: number
  observed: number
}

export interface Page<T> {
  items: T[]
  page: number
  pageCount: number
  total: number
  /** 1-based inclusive range of the items on this page; 0 when empty */
  from: number
  to: number
}

export interface DayGroup {
  key: string
  timestamp: number
  entries: HistoryEntry[]
}
