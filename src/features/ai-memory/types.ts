import type { HealthLevel } from '@/features/cameras/types'
import type { CameraZone, EventType, Severity } from '@/features/dashboard/types'

/** Where a piece of memory comes from. Nothing on this page is learned from real-world observation. */
export type MemoryBasis = 'declared' | 'derived'

export type EnvironmentKind = 'zone' | 'camera' | 'entrance' | 'route' | 'relationship'
export type PatternKind = 'recurring-activity' | 'seeded-insight'
export type TimelineKind = 'evidence' | 'pattern' | 'insight' | 'coverage' | 'review'

export type MemoryTab = 'environment' | 'patterns' | 'timeline' | 'policy'

/** An existing fact about the simulated environment: a zone, camera, entrance, route or relationship. */
export interface EnvironmentItem {
  id: string
  kind: EnvironmentKind
  title: string
  summary: string
  /** declared = listed in the simulated layout / camera records; derived = computed from declared facts */
  basis: MemoryBasis
  source: string
  /** Shared camera-zone taxonomy values this item touches */
  zones: CameraZone[]
  cameraIds: string[]
  facts: { label: string; value: string }[]
  /** Existing events recorded at the related cameras within the selected dates */
  observations: number
  lastObserved: number | undefined
  /** Why `lastObserved` may be missing */
  observationNote?: string
  link?: { to: string; label: string }
}

export type UncertaintyLevel = 'low' | 'medium' | 'high'

export interface Uncertainty {
  level: UncertaintyLevel
  reasons: string[]
}

export interface SecurityRelevance {
  relevant: boolean
  reasons: string[]
}

/** A proposed pattern: a counting rule over existing events, or a seeded insight. Reviewable by an operator. */
export interface Pattern {
  id: string
  kind: PatternKind
  title: string
  statement: string
  cameraId: string
  zone: CameraZone
  eventType: EventType
  /** Local time band covering the supporting events, e.g. "21:10–22:40" */
  timeBand: string
  /** IDs of existing events that support the pattern (never copied or created) */
  evidenceEventIds: string[]
  observations: number
  firstObserved: number | undefined
  lastObserved: number | undefined
  /** 0–1. A counting heuristic for recurring activity, or a seeded value for seeded insights. */
  confidence: number
  confidenceBasis: 'heuristic' | 'seeded'
  uncertainty: Uncertainty
  evidenceSource: { label: string; detail: string }
  /** How the pattern was proposed, in words */
  rule: string
  severity?: Severity
  health: HealthLevel
  securityRelevance: SecurityRelevance
  investigationId?: string
}

export type ReviewStatus = 'proposed' | 'approved' | 'rejected' | 'corrected'
export type ReviewAction = 'approve' | 'reject' | 'correct' | 'reset'

export interface Correction {
  title: string
  statement: string
}

export interface ReviewRecord {
  status: Exclude<ReviewStatus, 'proposed'>
  decidedAt: number
  note?: string
  correction?: Correction
  /** True when a security-relevant decision was explicitly authorised by the operator */
  authorised: boolean
  authorisationReason?: string
}

export interface AuditEntry {
  id: string
  patternId: string
  patternTitle: string
  action: ReviewAction
  at: number
  note?: string
  authorised: boolean
  authorisationReason?: string
  cameraId: string
  zone: CameraZone
}

export interface TimelineEntry {
  id: string
  at: number
  kind: TimelineKind
  title: string
  detail: string
  cameraId?: string
  zone?: CameraZone
  link?: { to: string; label: string }
}

export interface HeatmapCell {
  zone: CameraZone
  hour: number
  count: number
}

export interface PolicyItem {
  id: string
  group: 'restricted-zone' | 'operator-safeguard'
  title: string
  statement: string
  /** Where this exists in the app today */
  source: string
  enforcedBy: string
}

export interface MemoryFilters {
  query: string
  camera: string
  zone: CameraZone | 'all'
  /** Memory type for the active tab, or `all` */
  type: string
  /** `YYYY-MM-DD`, local; empty = unbounded */
  from: string
  to: string
  status: ReviewStatus | 'all'
}

export interface MemoryParams {
  tab: MemoryTab
  filters: MemoryFilters
  patternId: string | null
}
