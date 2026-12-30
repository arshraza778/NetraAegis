import { DEMO_ANOMALIES, DEMO_EVENTS, getCamera } from '@/features/dashboard/data/demo-data'
import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { ActivityEvent, Camera } from '@/features/dashboard/types'
import { getSubject } from '@/features/person-search/data/simulated-subjects'
import { describeAppearance } from '@/features/person-search/lib/appearance'

import type {
  EvidenceItem,
  Investigation,
  InvestigationRecord,
  InvestigationSeed,
  ObservationSeed,
  TimelineEntry,
} from '../types'

const MIN = 60_000

/** Shared event lookup: live dashboard events first, seed events as fallback. */
export const lookupEvent = (events: ActivityEvent[], id: string) =>
  events.find((e) => e.id === id) ?? DEMO_EVENTS.find((e) => e.id === id)

export const isAlertEvent = (e: ActivityEvent | undefined) => e?.type === 'alert'

/** Reference time all relative offsets in a seed are measured from. */
export function baseTimeOf(seed: InvestigationSeed, events: ActivityEvent[]) {
  return lookupEvent(events, seed.primaryEventId)?.timestamp ?? seed.baseTime ?? Date.now()
}

interface RawObservation {
  id: string
  timestamp: number
  cameraId: string
  observation: string
  evidence: string
  subject: ObservationSeed['subject']
  confidence: number
  x: number
  tracked: boolean
  eventId?: string
}

function collectObservations(seed: InvestigationSeed, base: number): RawObservation[] {
  const raw: RawObservation[] = seed.observations.map((o, i) => ({
    id: o.id,
    timestamp: base + o.at * MIN,
    cameraId: o.cameraId,
    observation: o.observation,
    evidence: o.evidence,
    subject: o.subject,
    confidence: o.confidence,
    x: o.x ?? 0.3 + ((i * 0.21) % 0.4),
    tracked: false,
    eventId: o.eventId,
  }))

  // Appearance-track sightings are reused from Person Search, re-anchored to this case.
  const subject = seed.track ? getSubject(seed.track.subjectId) : undefined
  if (seed.track && subject) {
    const last = Math.max(...subject.sightings.map((s) => s.timestamp))
    for (const s of subject.sightings) {
      raw.push({
        id: `trk-${s.id}`,
        timestamp: base + seed.track.lastSightingAt * MIN - (last - s.timestamp),
        cameraId: s.cameraId,
        observation: `Appearance track ${subject.id} (${describeAppearance(subject.appearance)}) seen here, ${s.visibility.replace('-', ' ')} view. Clothing similarity only.`,
        evidence: `Placeholder frame: faceless clothing silhouette for track ${subject.id}. Not real footage and not an identification.`,
        subject: 'person',
        confidence: s.linkConfidence,
        x: s.frameX,
        tracked: true,
      })
    }
  }
  return raw.sort((a, b) => a.timestamp - b.timestamp)
}

export function buildInvestigation(
  seed: InvestigationSeed,
  record: InvestigationRecord,
  events: ActivityEvent[],
): Investigation {
  const primaryEvent = lookupEvent(events, seed.primaryEventId)
  const base = baseTimeOf(seed, events)
  const raw = collectObservations(seed, base)
  const number = seed.id.replace(/^INV-/, '')

  const timeline: TimelineEntry[] = []
  const evidence: EvidenceItem[] = []
  raw.forEach((o, index) => {
    const evidenceId = `EV-${number}-${String(index + 1).padStart(2, '0')}`
    const camera = getCamera(o.cameraId)
    timeline.push({
      id: o.id,
      timestamp: o.timestamp,
      camera,
      cameraId: o.cameraId,
      observation: o.observation,
      confidence: o.confidence,
      tracked: o.tracked,
      evidenceId,
      eventId: o.eventId,
    })
    evidence.push({
      id: evidenceId,
      cameraId: o.cameraId,
      camera,
      timestamp: o.timestamp,
      description: o.evidence,
      subject: o.subject,
      x: o.x,
      confidence: o.confidence,
      index,
    })
  })

  // Cameras: primary alert camera first, then in order of first appearance.
  const cameraIds = [
    ...(primaryEvent?.cameraId ? [primaryEvent.cameraId] : []),
    ...timeline.map((t) => t.cameraId),
  ].filter((id, i, all) => all.indexOf(id) === i)
  const cameras = cameraIds.map((id) => getCamera(id)).filter((c): c is Camera => Boolean(c))

  const primaryCamera = getCamera(primaryEvent?.cameraId) ?? cameras[0]
  const zones = [...new Set(cameras.map((c) => c.zone))]
  const location = primaryCamera
    ? `${primaryCamera.location}${zones.length > 1 ? ` (+${zones.length - 1} more area${zones.length > 2 ? 's' : ''}: ${zones.filter((z) => z !== primaryCamera.zone).map((z) => ZONE_LABELS[z]).join(', ')})` : ''}`
    : 'Location not recorded'

  const relatedEvents = seed.related.flatMap((r) => {
    const event = lookupEvent(events, r.eventId)
    return event ? [{ event, relation: r.relation }] : []
  })

  const stamps = timeline.map((t) => t.timestamp)
  const acknowledged = isAlertEvent(primaryEvent) ? Boolean(primaryEvent?.acknowledged) : record.acknowledgedAt !== undefined

  return {
    id: seed.id,
    seed,
    title: seed.title,
    summary: seed.summary,
    severity: seed.severity,
    status: record.status,
    acknowledged,
    primaryEvent,
    location,
    firstDetected: stamps.length ? Math.min(...stamps) : base,
    lastObserved: stamps.length ? Math.max(...stamps) : base,
    cameras,
    relatedEvents,
    timeline,
    evidence,
    track: seed.track ? getSubject(seed.track.subjectId) : undefined,
    anomaly: DEMO_ANOMALIES.find((a) => a.id === seed.anomalyId),
    ai: seed.ai,
    review: record.review,
    notes: record.notes,
    activity: record.activity,
  }
}

