/**
 * ============================================================================
 *  SIMULATED DEMO DATA — per-camera activity history
 * ============================================================================
 *  Generates a fictional, deterministic activity history for each demo camera
 *  (seeded by camera number, so it is stable between visits). The camera page
 *  merges this with the shared dashboard events for the same camera.
 * ============================================================================
 */
import type { ActivityEvent, Camera, CameraZone, DetectionCategory, EventType, Severity } from '@/features/dashboard/types'

/** Fixed reference time so generated history stays put while the app is open. */
const SESSION_START = Date.now()

interface Template {
  type: EventType
  severity: Severity
  title: string
  description: string
  category?: DetectionCategory
}

const ZONE_TEMPLATES: Record<CameraZone, Template[]> = {
  entry: [
    { type: 'access', severity: 'info', title: 'Resident vehicle entered', description: 'Registered plate matched (demo)' },
    { type: 'access', severity: 'info', title: 'Visitor checked in', description: 'Guest pass issued at the security desk' },
    { type: 'detection', severity: 'low', title: 'Delivery agent identified', description: 'Courier with parcel', category: 'deliveries' },
    { type: 'detection', severity: 'low', title: 'Pedestrian passed', description: 'Person walking through the gate', category: 'people' },
  ],
  lobby: [
    { type: 'detection', severity: 'low', title: 'Resident entered lobby', description: 'Single person, towards the lifts', category: 'people' },
    { type: 'access', severity: 'info', title: 'Visitor escorted', description: 'Guest accompanied by a resident' },
    { type: 'detection', severity: 'low', title: 'Lobby occupancy changed', description: 'People in view updated', category: 'people' },
  ],
  parking: [
    { type: 'detection', severity: 'low', title: 'Vehicle parked', description: 'Car occupied a free bay', category: 'vehicles' },
    { type: 'detection', severity: 'low', title: 'Vehicle departed', description: 'Car left its bay', category: 'vehicles' },
    { type: 'detection', severity: 'low', title: 'Person near vehicles', description: 'Brief presence, no dwell', category: 'people' },
  ],
  amenity: [
    { type: 'detection', severity: 'low', title: 'Occupancy changed', description: 'People in the area updated', category: 'people' },
    { type: 'detection', severity: 'low', title: 'Group detected', description: 'Several people together', category: 'people' },
    { type: 'detection', severity: 'info', title: 'Area cleared', description: 'No people in view', category: 'people' },
  ],
  perimeter: [
    { type: 'detection', severity: 'low', title: 'Motion along wall', description: 'Short movement near the boundary', category: 'people' },
    { type: 'detection', severity: 'info', title: 'Animal detected', description: 'Small animal near the wall', category: 'animals' },
    { type: 'access', severity: 'info', title: 'Guard patrol passed', description: 'Scheduled patrol checkpoint' },
  ],
}

const HEALTH_CHECK: Template = {
  type: 'system',
  severity: 'info',
  title: 'Scheduled health check passed',
  description: 'Stream, storage and heartbeat OK',
}

/** Small deterministic PRNG (mulberry32). */
function seeded(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const cache = new Map<string, ActivityEvent[]>()

/** ~2–3 hours of simulated history for one camera, newest first. */
export function getCameraHistory(camera: Camera): ActivityEvent[] {
  const cached = cache.get(camera.id)
  if (cached) return cached

  const rand = seeded(camera.number * 7919)
  const templates = ZONE_TEMPLATES[camera.zone]
  const events: ActivityEvent[] = []
  let t = SESSION_START - 3 * 60_000

  for (let i = 0; i < 14; i++) {
    t -= Math.round((5 + rand() * 9) * 60_000)
    const offlineNow = camera.status === 'offline' && camera.lastSeen !== undefined && t > camera.lastSeen
    const template: Template = offlineNow
      ? { type: 'system', severity: 'medium', title: 'Reconnect attempt failed', description: 'Device did not respond' }
      : i % 5 === 4
        ? HEALTH_CHECK
        : templates[Math.floor(rand() * templates.length)]

    events.push({ id: `${camera.id}-hist-${i}`, timestamp: t, cameraId: camera.id, ...template })
  }

  if (camera.status === 'offline' && camera.lastSeen !== undefined) {
    events.push({
      id: `${camera.id}-hist-signal-lost`,
      type: 'system',
      severity: 'high',
      title: 'Video signal lost',
      description: 'Stream stopped and heartbeat checks began failing',
      cameraId: camera.id,
      timestamp: camera.lastSeen,
    })
  }

  const sorted = events.sort((a, b) => b.timestamp - a.timestamp)
  cache.set(camera.id, sorted)
  return sorted
}
