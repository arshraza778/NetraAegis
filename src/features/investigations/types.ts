import type { Camera, ActivityEvent } from '@/features/dashboard/types'
import type { SimulatedSubject } from '@/features/person-search/types'

export type InvestigationSeverity = 'critical' | 'high' | 'medium' | 'low'
export type InvestigationStatus = 'open' | 'under-review' | 'resolved'
export type ReviewState = 'not-requested' | 'pending' | 'reviewed'
export type ReviewOutcome = 'supported' | 'not-supported' | 'inconclusive'

/** What the placeholder evidence frame depicts (drives the simulated overlay only). */
export type EvidenceSubject = 'person' | 'vehicle' | 'group' | 'motion' | 'object' | 'offline' | 'none'

/** Seed definition of one timeline observation. Times are minutes relative to the primary event. */
export interface ObservationSeed {
  id: string
  cameraId: string
  /** Minutes relative to the primary event (negative = before). Ignored when `sighting` is set. */
  at: number
  observation: string
  evidence: string
  subject: EvidenceSubject
  confidence: number
  /** Position of the subject in the frame, 0–1 */
  x?: number
  eventId?: string
}

/** Pulls observations from an existing Person Search appearance track instead of redefining them. */
export interface TrackLink {
  subjectId: string
  /** Where the track's last sighting falls, in minutes relative to the primary event */
  lastSightingAt: number
}

export interface AiSummarySeed {
  headline: string
  paragraphs: string[]
  confidence: number
  confidenceNote: string
  uncertainties: string[]
  nextSteps: string[]
}

export interface InvestigationSeed {
  id: string
  title: string
  severity: InvestigationSeverity
  /** Plain-language summary of what the system recorded (no conclusions about people) */
  summary: string
  /** Existing alert / incident event in the shared dashboard store */
  primaryEventId: string
  related: { eventId: string; relation: string }[]
  observations: ObservationSeed[]
  track?: TrackLink
  anomalyId?: string
  ai: AiSummarySeed
  initial: {
    status: InvestigationStatus
    review: ReviewState
    reviewReason?: string
    reviewOutcome?: ReviewOutcome
    reviewComment?: string
    notes?: { text: string; author: string; afterPrimary: number }[]
  }
  /** Created from an alert at runtime rather than seeded */
  generated?: boolean
  /** Fallback reference time for generated cases if the source event leaves the live feed */
  baseTime?: number
}

export interface InvestigationNote {
  id: string
  text: string
  author: string
  createdAt: number
}

export interface ActivityEntry {
  id: string
  at: number
  text: string
}

export interface HumanReview {
  state: ReviewState
  requestedAt?: number
  requestedBy?: string
  reason?: string
  completedAt?: number
  outcome?: ReviewOutcome
  comment?: string
}

/** Management state kept per investigation (everything else is derived from shared records). */
export interface InvestigationRecord {
  status: InvestigationStatus
  /** Acknowledgement of investigations whose primary event is not an alert */
  acknowledgedAt?: number
  review: HumanReview
  notes: InvestigationNote[]
  activity: ActivityEntry[]
}

export interface TimelineEntry {
  id: string
  timestamp: number
  camera: Camera | undefined
  cameraId: string
  observation: string
  confidence: number
  /** Appearance-track link rather than a detection */
  tracked: boolean
  evidenceId: string
  eventId?: string
}

export interface EvidenceItem {
  id: string
  cameraId: string
  camera: Camera | undefined
  timestamp: number
  description: string
  subject: EvidenceSubject
  x: number
  confidence: number
  /** Camera status when the frame was recorded is unknown; this is the camera's current state */
  index: number
}

export interface Investigation {
  id: string
  seed: InvestigationSeed
  title: string
  summary: string
  severity: InvestigationSeverity
  status: InvestigationStatus
  acknowledged: boolean
  primaryEvent: ActivityEvent | undefined
  location: string
  firstDetected: number
  lastObserved: number
  cameras: Camera[]
  relatedEvents: { event: ActivityEvent; relation: string }[]
  timeline: TimelineEntry[]
  evidence: EvidenceItem[]
  track: SimulatedSubject | undefined
  anomaly: { title: string; detail: string; confidence: number } | undefined
  ai: AiSummarySeed
  review: HumanReview
  notes: InvestigationNote[]
  activity: ActivityEntry[]
}
