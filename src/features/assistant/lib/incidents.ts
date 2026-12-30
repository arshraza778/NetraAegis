import { DEMO_ANOMALIES, DEMO_EVENTS } from '@/features/dashboard/data/demo-data'
import { dashboardStore } from '@/features/dashboard/store'
import type { ActivityEvent } from '@/features/dashboard/types'

/**
 * Incidents are the platform's existing alert / system events (shared with the
 * Overview feed and the camera pages). No separate incident records exist.
 */
export function isIncident(event: ActivityEvent) {
  return event.type === 'alert' || (event.type === 'system' && event.severity !== 'info')
}

/** All incident events currently known, newest first (live store first, seed data as fallback). */
export function getIncidents(): ActivityEvent[] {
  const live = dashboardStore.getState().events
  const seen = new Set(live.map((e) => e.id))
  return [...live, ...DEMO_EVENTS.filter((e) => !seen.has(e.id))]
    .filter(isIncident)
    .sort((a, b) => b.timestamp - a.timestamp)
}

export function getIncident(id: string): ActivityEvent | undefined {
  return (
    dashboardStore.getState().events.find((e) => e.id === id) ?? DEMO_EVENTS.find((e) => e.id === id)
  )
}

/** Display form of an event id, e.g. evt-002 → EVT-002 */
export const incidentLabel = (id: string) => (id.startsWith('sim-') ? `SIM-${id.slice(-4)}` : id.toUpperCase())

export const anomalyForCamera = (cameraId?: string) => DEMO_ANOMALIES.find((a) => a.cameraId === cameraId)
