import { getCamera } from '@/features/dashboard/data/demo-data'
import type { ActivityEvent } from '@/features/dashboard/types'
import { incidentLabel } from '@/features/assistant/lib/incidents'

import type { InvestigationSeed, InvestigationSeverity } from '../types'

const WINDOW_MIN = 30
const SEVERITY: Record<ActivityEvent['severity'], InvestigationSeverity> = { high: 'high', medium: 'medium', low: 'low', info: 'low' }
const CONFIDENCE: Record<ActivityEvent['type'], number> = { alert: 0.8, detection: 0.75, access: 0.9, system: 0.95 }

/**
 * Builds a simulated investigation for an existing alert / incident that has no
 * seeded case (e.g. an alert from the live simulation). Observations come from
 * events already on the same camera; no records are created or duplicated.
 */
export function seedFromEvent(event: ActivityEvent, events: ActivityEvent[]): InvestigationSeed {
  const camera = getCamera(event.cameraId)
  const nearby = events
    .filter((e) => e.id !== event.id && e.cameraId === event.cameraId && e.timestamp <= event.timestamp && event.timestamp - e.timestamp <= WINDOW_MIN * 60_000)
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 3)

  const observe = (e: ActivityEvent, i: number) => ({
    id: `o${i + 1}`,
    cameraId: e.cameraId ?? event.cameraId ?? '',
    at: (e.timestamp - event.timestamp) / 60_000,
    observation: `${e.title}${e.description ? `: ${e.description}` : ''}.`,
    evidence: `Placeholder frame for “${e.title}”. Not real footage.`,
    subject: e.type === 'system' ? ('offline' as const) : e.category === 'vehicles' ? ('vehicle' as const) : e.category === 'people' || e.category === 'faces' ? ('person' as const) : ('motion' as const),
    confidence: CONFIDENCE[e.type],
    eventId: e.id,
  })

  return {
    id: `INV-${incidentLabel(event.id)}`,
    title: event.title,
    severity: SEVERITY[event.severity],
    summary: `${event.description ?? event.title}${camera ? ` Recorded by ${camera.name} (${camera.id}).` : ''} This case was opened from the alert and has no further analysis; the summary below is an automatic placeholder.`,
    primaryEventId: event.id,
    related: [],
    observations: [...nearby.reverse(), event].map(observe),
    ai: {
      headline: 'Automatic placeholder summary for a newly opened case.',
      paragraphs: [`The system logged “${event.title.toLowerCase()}”. Only the logged event and nearby events on the same camera are available, so no pattern has been assessed.`],
      confidence: CONFIDENCE[event.type] - 0.15,
      confidenceNote: 'Based on a single logged event. No cross-camera analysis has been run.',
      uncertainties: ['Cause and context are unknown.', 'No other cameras have been checked.'],
      nextSteps: ['Open the camera and review the footage around this time.'],
    },
    initial: { status: 'open', review: 'not-requested' },
    generated: true,
    baseTime: event.timestamp,
  }
}
