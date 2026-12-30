import { getCameraHealth } from '@/features/cameras/data/camera-health'
import { DEMO_ANOMALIES, DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import type { Anomaly, Camera } from '@/features/dashboard/types'
import { AREAS, CONNECTIONS, PORTALS } from '@/features/environment-map/data/layout'
import type { MapArea, MapConnection, MapPortal } from '@/features/environment-map/types'
import type { HistoryEntry } from '@/features/event-history/types'
import { SIMULATED_INVESTIGATIONS } from '@/features/investigations/data/simulated-investigations'

import type { AuditEntry, EnvironmentItem, MemoryFilters, Pattern, ReviewRecord, TimelineEntry } from '../types'
import { buildEnvironment } from './environment'
import { derivePatterns } from './patterns'
import { buildTimeline } from './timeline'
import { dayBoundary } from './time'

export interface MemoryInput {
  entries: HistoryEntry[]
  cameras?: Camera[]
  areas?: MapArea[]
  portals?: MapPortal[]
  connections?: MapConnection[]
  anomalies?: Anomaly[]
  seeds?: { id: string; primaryEventId: string; anomalyId?: string }[]
  getHealth?: (cameraId: string) => { level: 'healthy' | 'degraded' | 'critical' }
  audit?: AuditEntry[]
  /** Selected dates, `YYYY-MM-DD`; empty = every retained record */
  from?: string
  to?: string
}

export interface Memory {
  environment: EnvironmentItem[]
  patterns: Pattern[]
  timeline: TimelineEntry[]
  /** Existing events inside the selected dates */
  scoped: HistoryEntry[]
  /** What the platform retains, regardless of the selected dates */
  retained: { count: number; earliest: number | undefined; latest: number | undefined; minutes: number }
}

/**
 * Builds all memory from existing records. Only the date range narrows what evidence is used;
 * the declared environment is always listed. Nothing is stored, copied or invented.
 */
export function buildMemory(input: MemoryInput): Memory {
  const cameras = input.cameras ?? DEMO_CAMERAS
  const areas = input.areas ?? AREAS
  const portals = input.portals ?? PORTALS
  const connections = input.connections ?? CONNECTIONS
  const getHealth = input.getHealth ?? getCameraHealth
  const from = input.from ? dayBoundary(input.from, 'start') : undefined
  const to = input.to ? dayBoundary(input.to, 'end') : undefined

  const times = input.entries.map((e) => e.event.timestamp)
  const earliest = times.length ? Math.min(...times) : undefined
  const latest = times.length ? Math.max(...times) : undefined
  const minutes = earliest !== undefined && latest !== undefined ? (latest - earliest) / 60_000 : 0

  const scoped = input.entries.filter((e) => (from === undefined || e.event.timestamp >= from) && (to === undefined || e.event.timestamp <= to))

  const environment = buildEnvironment({ cameras, areas, portals, connections, scoped, getHealth })
  const patterns = derivePatterns({
    scoped,
    cameras,
    areas,
    portals,
    getHealth,
    windowMinutes: minutes,
    anomalies: input.anomalies ?? DEMO_ANOMALIES,
    seeds: input.seeds ?? SIMULATED_INVESTIGATIONS.map((s) => ({ id: s.id, primaryEventId: s.primaryEventId, anomalyId: s.anomalyId })),
  })
  const timeline = buildTimeline({ scoped, cameras, patterns, audit: input.audit ?? [], from, to })
  return { environment, patterns, timeline, scoped, retained: { count: input.entries.length, earliest, latest, minutes } }
}

/* ------------------------------- Filtering ------------------------------- */

export const ENVIRONMENT_TYPES = ['zone', 'camera', 'entrance', 'route', 'relationship'] as const
export const PATTERN_TYPES = ['recurring-activity', 'seeded-insight'] as const
export const TIMELINE_TYPES = ['evidence', 'pattern', 'insight', 'coverage', 'review'] as const

const matches = (haystack: string, query: string) => {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const text = haystack.toLowerCase()
  return terms.every((t) => text.includes(t))
}
const validType = (type: string, allowed: readonly string[]) => (allowed.includes(type) ? type : 'all')

export function filterEnvironment(items: EnvironmentItem[], f: MemoryFilters): EnvironmentItem[] {
  const type = validType(f.type, ENVIRONMENT_TYPES)
  return items.filter(
    (i) =>
      (type === 'all' || i.kind === type) &&
      (f.camera === 'all' || i.cameraIds.includes(f.camera)) &&
      (f.zone === 'all' || i.zones.includes(f.zone)) &&
      matches([i.title, i.summary, i.kind, i.source, ...i.facts.map((x) => `${x.label} ${x.value}`)].join(' '), f.query),
  )
}

export function filterPatterns(patterns: Pattern[], f: MemoryFilters, reviews: Record<string, ReviewRecord>): Pattern[] {
  const type = validType(f.type, PATTERN_TYPES)
  return patterns.filter((p) => {
    const status = reviews[p.id]?.status ?? 'proposed'
    return (
      (type === 'all' || p.kind === type) &&
      (f.camera === 'all' || p.cameraId === f.camera) &&
      (f.zone === 'all' || p.zone === f.zone) &&
      (f.status === 'all' || status === f.status) &&
      matches([p.title, p.statement, p.cameraId, p.zone, p.eventType, p.timeBand, p.evidenceSource.label, reviews[p.id]?.correction?.title ?? '', reviews[p.id]?.correction?.statement ?? ''].join(' '), f.query)
    )
  })
}

export function filterTimeline(entries: TimelineEntry[], f: MemoryFilters): TimelineEntry[] {
  const type = validType(f.type, TIMELINE_TYPES)
  return entries.filter(
    (t) =>
      (type === 'all' || t.kind === type) &&
      (f.camera === 'all' || t.cameraId === f.camera) &&
      (f.zone === 'all' || t.zone === f.zone) &&
      matches(`${t.title} ${t.detail}`, f.query),
  )
}
