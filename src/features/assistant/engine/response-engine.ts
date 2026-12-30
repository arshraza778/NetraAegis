/**
 * ============================================================================
 *  SCRIPTED DEMO ASSISTANT — no AI model, no external API
 * ============================================================================
 *  Matches the question against a handful of intents and assembles a
 *  structured answer from the platform's existing simulated data: cameras,
 *  alerts, AI anomalies, camera health and camera history. It never creates
 *  cameras or incidents of its own; every reference points at an existing id.
 * ============================================================================
 */
import { getCameraHealth } from '@/features/cameras/data/camera-health'
import { getCameraHistory } from '@/features/cameras/data/camera-timeline'
import { DEMO_ANOMALIES, DEMO_CAMERAS, DETECTION_LABELS, getCamera } from '@/features/dashboard/data/demo-data'
import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import { dashboardStore } from '@/features/dashboard/store'
import type { ActivityEvent, Camera, DetectionCategory } from '@/features/dashboard/types'
import { formatNumber, formatShortTime } from '@/lib/format'

import { anomalyForCamera, getIncidents, incidentLabel } from '../lib/incidents'
import type { AssistantResponse, TimelineEntry } from '../types'

const HISTORY_NOTE = 'The demo dataset only holds about three hours of simulated history.'

/* ------------------------------------------------------------------------ */
/*  Data helpers                                                             */
/* ------------------------------------------------------------------------ */

const sharedEvents = () => dashboardStore.getState().events

/** Shared feed events + generated history for a camera, newest first, de-duplicated. */
function cameraEvents(camera: Camera): ActivityEvent[] {
  const seen = new Set<string>()
  return [...sharedEvents().filter((e) => e.cameraId === camera.id), ...getCameraHistory(camera)]
    .filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)))
    .sort((a, b) => b.timestamp - a.timestamp)
}

const cam = (id: string) => getCamera(id)!
const camLabel = (c: Camera) => `${c.name} (${c.id})`
const pct = (n: number) => `${Math.round(n * 100)}%`
const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
const toTimeline = (events: ActivityEvent[]): TimelineEntry[] =>
  events.map(({ id, timestamp, title, type, severity, cameraId }) => ({ id, timestamp, title, type, severity, cameraId }))

function alertStatus(e: ActivityEvent) {
  return e.resolved ? 'resolved' : e.acknowledged ? 'acknowledged' : 'awaiting review'
}

/* ------------------------------------------------------------------------ */
/*  Intents                                                                  */
/* ------------------------------------------------------------------------ */

function mainEntrance(): AssistantResponse {
  const cameras = ['CAM-01', 'CAM-02'].map(cam)
  const since = startOfToday()
  const events = cameras.flatMap((c) => cameraEvents(c)).filter((e) => e.timestamp >= since)
  const count = (pred: (e: ActivityEvent) => boolean) => events.filter(pred).length
  const alerts = events.filter((e) => e.type === 'alert').sort((a, b) => b.timestamp - a.timestamp)
  const anomaly = anomalyForCamera('CAM-01')

  return {
    summary: `The main entrance has been busy but mostly routine today, with ${alerts.length} alert${alerts.length === 1 ? '' : 's'} at the gate.`,
    observed: [
      `${events.length} events recorded on the main-gate cameras since 00:00.`,
      `Access events: ${count((e) => e.type === 'access')} · AI detections: ${count((e) => e.type === 'detection')} (including ${count((e) => e.category === 'deliveries')} deliveries).`,
      ...alerts.map((a) => `${a.title} at ${formatShortTime(a.timestamp)} on ${a.cameraId} — ${alertStatus(a)}.`),
      ...cameras.map((c) => `${camLabel(c)} is online · health ${getCameraHealth(c.id).score}/100 · ${c.peopleInView} people and ${c.vehiclesInView} vehicles in view now.`),
    ],
    interpretation: [
      'Gate traffic matches a normal residential pattern: residents leaving, deliveries arriving and pre-approved visitors.',
      anomaly
        ? `The tailgating alert suggests the barrier stayed open long enough for two vehicles. It is worth checking the barrier close timing (AI anomaly score ${pct(anomaly.confidence)}).`
        : 'Nothing at the gate stands out as unusual.',
    ],
    confidence: {
      level: 'medium',
      score: anomaly?.confidence ?? null,
      note: `Counts come straight from the simulated feed. The tailgating reading is inferred from vehicle spacing and has not been confirmed by a guard. ${HISTORY_NOTE}`,
    },
    cameraIds: cameras.map((c) => c.id),
    incidentIds: alerts.map((a) => a.id),
    followUps: ['Show the activity timeline for CAM-01.', 'Show unusual activities in the last 24 hours.'],
  }
}

function unusualActivity(): AssistantResponse {
  const alerts = getIncidents().filter((e) => e.type === 'alert')
  const systemIncidents = getIncidents().filter((e) => e.type === 'system')
  const degraded = DEMO_CAMERAS.filter((c) => c.status !== 'offline' && getCameraHealth(c.id).level !== 'healthy')

  return {
    summary: `I found ${DEMO_ANOMALIES.length} AI-flagged anomalies, ${alerts.length} alerts and ${systemIncidents.length} camera fault${systemIncidents.length === 1 ? '' : 's'} in the available data.`,
    observed: [
      ...DEMO_ANOMALIES.map((a) => `${a.title} on ${a.cameraId} (${cam(a.cameraId).name}): ${a.detail} AI score ${pct(a.confidence)}.`),
      ...alerts.map((a) => `Alert ${incidentLabel(a.id)}: ${a.title} at ${formatShortTime(a.timestamp)} — ${alertStatus(a)}.`),
      ...systemIncidents.map((e) => `${incidentLabel(e.id)}: ${e.title} on ${e.cameraId} at ${formatShortTime(e.timestamp)}.`),
      ...(degraded.length ? [`Degraded but online: ${degraded.map((c) => `${c.id} (${getCameraHealth(c.id).issues[0]?.toLowerCase()})`).join('; ')}.`] : []),
    ],
    interpretation: [
      'Highest priority: the loitering pattern in visitor parking. Repeated re-entry with long dwell time near parked vehicles deserves a guard check.',
      'The north side has two overlapping issues. There is perimeter motion along the north wall, and the rear service gate camera nearby is offline, which leaves a blind spot.',
      'The tailgating alert at the main gate is lower risk and was already acknowledged.',
    ],
    confidence: {
      level: 'medium',
      score: null,
      note: `Each finding is listed with its AI score, but the scores are simulated. I could not cover the full 24 hours: ${HISTORY_NOTE.toLowerCase()}`,
    },
    cameraIds: [...new Set([...DEMO_ANOMALIES.map((a) => a.cameraId), ...systemIncidents.flatMap((e) => (e.cameraId ? [e.cameraId] : []))])],
    incidentIds: [...alerts, ...systemIncidents].map((e) => e.id),
    followUps: ['Investigate the latest parking incident.', 'Which cameras are offline?'],
  }
}

function offlineCameras(): AssistantResponse {
  const offline = DEMO_CAMERAS.filter((c) => c.status === 'offline')
  const degraded = DEMO_CAMERAS.filter((c) => c.status !== 'offline' && getCameraHealth(c.id).level !== 'healthy')
  const incidents = getIncidents().filter((e) => e.type === 'system' && offline.some((c) => c.id === e.cameraId))

  if (offline.length === 0) {
    return {
      summary: `All ${DEMO_CAMERAS.length} cameras are online.`,
      observed: [`${DEMO_CAMERAS.length} of ${DEMO_CAMERAS.length} cameras are reporting heartbeats.`],
      interpretation: ['No coverage gaps right now.'],
      confidence: { level: 'high', score: null, note: 'Read directly from the simulated heartbeat monitor.' },
      cameraIds: [],
      incidentIds: [],
    }
  }

  return {
    summary: `${offline.length} of ${DEMO_CAMERAS.length} cameras ${offline.length === 1 ? 'is' : 'are'} offline: ${offline.map((c) => c.name).join(', ')}.`,
    observed: [
      ...offline.flatMap((c) => {
        const h = getCameraHealth(c.id)
        return [
          `${camLabel(c)}, ${c.location}: no signal since ${c.lastSeen ? formatShortTime(c.lastSeen) : 'unknown'}.`,
          `Health ${h.score}/100 (${h.level}) · recording ${h.recording} · issues: ${h.issues.join('; ').toLowerCase()}.`,
        ]
      }),
      ...(degraded.length ? [`Online but degraded: ${degraded.map((c) => `${camLabel(c)} — health ${getCameraHealth(c.id).score}`).join(', ')}.`] : []),
    ],
    interpretation: [
      'The video stream and heartbeat stopped at the same moment. That usually points to a power or network fault at the device rather than a camera setting.',
      'While it is down, the rear service gate is unmonitored. A guard check or temporary patrol is advisable.',
    ],
    confidence: {
      level: 'high',
      score: null,
      note: 'The offline status is read directly from the simulated heartbeat monitor. The likely cause (power or network) is a guess and needs an on-site check.',
    },
    cameraIds: [...offline, ...degraded].map((c) => c.id),
    incidentIds: incidents.map((e) => e.id),
    followUps: ['Show unusual activities in the last 24 hours.'],
  }
}

function latestParkingIncident(): AssistantResponse {
  const parkingIds = DEMO_CAMERAS.filter((c) => c.zone === 'parking').map((c) => c.id)
  const incident = getIncidents().find((e) => e.cameraId && parkingIds.includes(e.cameraId))

  if (!incident?.cameraId) {
    return {
      summary: 'There are no recorded incidents on the parking cameras.',
      observed: [`Parking cameras checked: ${parkingIds.join(', ')}.`],
      interpretation: ['Parking areas look quiet in the available data.'],
      confidence: { level: 'low', score: null, note: HISTORY_NOTE },
      cameraIds: parkingIds,
      incidentIds: [],
    }
  }

  const camera = cam(incident.cameraId)
  const anomaly = anomalyForCamera(camera.id)
  const detections = camera.detections.map((d) => `${d.label} ${pct(d.confidence)}`).join(', ')

  return {
    summary: `The latest parking incident is ${incidentLabel(incident.id)}: ${incident.title.toLowerCase()} in ${camera.name.toLowerCase()} at ${formatShortTime(incident.timestamp)}.`,
    observed: [
      `${incident.title} on ${camLabel(camera)} at ${formatShortTime(incident.timestamp)} — ${incident.description ?? 'no description'}.`,
      `Status: ${alertStatus(incident)} · severity ${incident.severity}.`,
      ...(anomaly ? [`Related AI anomaly: ${anomaly.detail}`] : []),
      `Currently in view: ${camera.peopleInView} person, ${camera.vehiclesInView} vehicles. Live detections: ${detections || 'none'}.`,
      `Camera health ${getCameraHealth(camera.id).score}/100, so the footage quality is reliable.`,
    ],
    interpretation: [
      'Repeated re-entry with long dwell time near parked cars fits a pattern often seen before vehicle tampering or theft attempts.',
      'It also fits innocent behaviour, such as someone waiting for a ride or looking for their car. The visitor log should be checked before escalating.',
      `Suggested next steps: send a guard to ${camera.location.toLowerCase()}, review the last 20 minutes on ${camera.id}, and cross-check the visitor log.`,
    ],
    confidence: {
      level: anomaly && anomaly.confidence >= 0.85 ? 'high' : 'medium',
      score: anomaly?.confidence ?? null,
      note: 'The behaviour pattern is detected with high confidence. Intent cannot be determined from video alone, so treat this as a lead rather than a conclusion.',
    },
    cameraIds: [camera.id, ...parkingIds.filter((id) => id !== camera.id)],
    incidentIds: [incident.id],
    followUps: [`Show the activity timeline for ${camera.id}.`, 'Show unusual activities in the last 24 hours.'],
  }
}

function cameraTimeline(camera: Camera, askedAs?: string): AssistantResponse {
  const events = cameraEvents(camera)
  const shown = events.slice(0, 10)
  const byType = (t: ActivityEvent['type']) => events.filter((e) => e.type === t).length
  const alerts = events.filter((e) => e.type === 'alert')
  const oldest = events[events.length - 1]

  return {
    summary: `Here is the recent activity for ${camera.name} (${camera.id}), newest first.`,
    observed: [
      `${events.length} events since ${oldest ? formatShortTime(oldest.timestamp) : '—'}: ${byType('detection')} AI detections, ${byType('access')} access, ${byType('system')} system, ${byType('alert')} alerts.`,
      `Latest: ${shown[0] ? `${shown[0].title} at ${formatShortTime(shown[0].timestamp)}` : 'none'}.`,
      `${camLabel(camera)} is ${camera.status === 'offline' ? 'offline' : 'online'} · health ${getCameraHealth(camera.id).score}/100.`,
    ],
    interpretation: [
      alerts.length
        ? `There ${alerts.length === 1 ? 'is 1 alert' : `are ${alerts.length} alerts`} in this window. Everything else looks like routine ${ZONE_LABELS[camera.zone].toLowerCase()} activity.`
        : `No alerts in this window. Activity looks like routine ${ZONE_LABELS[camera.zone].toLowerCase()} traffic.`,
    ],
    confidence: {
      level: askedAs ? 'medium' : 'high',
      score: null,
      note: askedAs
        ? `I took "${askedAs}" to mean ${camera.location} (${camera.id}), the only camera on that building. ${HISTORY_NOTE}`
        : `Events are read directly from the camera's simulated history. ${HISTORY_NOTE}`,
    },
    cameraIds: [camera.id],
    incidentIds: alerts.map((a) => a.id),
    timeline: toTimeline(shown),
    followUps: [`What happened at the main entrance today?`],
  }
}

function buildingWithoutCamera(name: string): AssistantResponse {
  const towers = DEMO_CAMERAS.filter((c) => c.zone === 'lobby')
  return {
    summary: `No camera covers ${name}, so I have no activity for it.`,
    observed: [`Tower lobby cameras: ${towers.map((c) => `${c.name} (${c.id})`).join(', ')}.`],
    interpretation: [`${name} is not covered by any of the ${DEMO_CAMERAS.length} cameras. Consider this a coverage gap.`],
    confidence: { level: 'low', score: null, note: 'Based on the camera inventory. The building name may be spelled differently in your records.' },
    cameraIds: towers.map((c) => c.id),
    incidentIds: [],
  }
}

function cameraStatus(cameras: Camera[]): AssistantResponse {
  const incidents = getIncidents().filter((e) => cameras.some((c) => c.id === e.cameraId))
  return {
    summary: cameras.length === 1 ? `Status for ${camLabel(cameras[0])}.` : `Status for ${cameras.length} matching cameras.`,
    observed: cameras.map((c) => {
      const h = getCameraHealth(c.id)
      const det = c.detections.map((d) => d.label).join(', ') || 'no active detections'
      return c.status === 'offline'
        ? `${camLabel(c)}: offline since ${c.lastSeen ? formatShortTime(c.lastSeen) : 'unknown'} · health ${h.score}/100.`
        : `${camLabel(c)}: ${c.status === 'alert' ? 'online with an active alert' : 'online'} · health ${h.score}/100 · ${c.peopleInView} people, ${c.vehiclesInView} vehicles · ${det}.`
    }),
    interpretation: [
      cameras.some((c) => c.status !== 'online')
        ? 'At least one of these cameras needs attention. See the related incidents.'
        : 'All of these cameras are operating normally.',
    ],
    confidence: { level: 'high', score: null, note: 'Read directly from the simulated camera status and health data.' },
    cameraIds: cameras.map((c) => c.id),
    incidentIds: incidents.map((e) => e.id),
    followUps: cameras.length === 1 ? [`Show the activity timeline for ${cameras[0].id}.`] : undefined,
  }
}

function siteSummary(): AssistantResponse {
  const { detectionCounts } = dashboardStore.getState()
  const open = getIncidents().filter((e) => e.type === 'alert' && !e.acknowledged)
  const offline = DEMO_CAMERAS.filter((c) => c.status === 'offline')
  const total = Object.values(detectionCounts).reduce((s, n) => s + n, 0)
  return {
    summary: `${DEMO_CAMERAS.length - offline.length} of ${DEMO_CAMERAS.length} cameras online, ${open.length} alert${open.length === 1 ? '' : 's'} awaiting review.`,
    observed: [
      `Cameras: ${DEMO_CAMERAS.length - offline.length} online, ${offline.length} offline${offline.length ? ` (${offline.map((c) => c.name).join(', ')})` : ''}.`,
      `Alerts awaiting review: ${open.length ? open.map((a) => `${a.title} (${a.cameraId})`).join(', ') : 'none'}.`,
      `AI detections today: ${formatNumber(total)} — ${(Object.entries(detectionCounts) as [DetectionCategory, number][]).map(([k, n]) => `${DETECTION_LABELS[k]} ${formatNumber(n)}`).join(', ')}.`,
    ],
    interpretation: ['Overall the site is calm. The open alerts and the offline rear-gate camera are the items to act on.'],
    confidence: { level: 'high', score: null, note: 'Aggregated from the simulated dashboard data.' },
    cameraIds: [...new Set([...open.flatMap((a) => (a.cameraId ? [a.cameraId] : [])), ...offline.map((c) => c.id)])],
    incidentIds: open.map((a) => a.id),
    followUps: ['Show unusual activities in the last 24 hours.', 'Which cameras are offline?'],
  }
}

function fallback(): AssistantResponse {
  return {
    summary: 'I can’t answer that in this demo. I only understand a few scripted questions about cameras, alerts and activity.',
    observed: [],
    interpretation: [],
    confidence: { level: 'low', score: null, note: 'No matching scripted intent. No AI model is connected, so free-form questions are not understood.' },
    cameraIds: [],
    incidentIds: [],
    followUps: ['What happened at the main entrance today?', 'Which cameras are offline?', 'Give me a status summary.'],
  }
}

/* ------------------------------------------------------------------------ */
/*  Router                                                                   */
/* ------------------------------------------------------------------------ */

const LOCATION_KEYWORDS: [RegExp, string[]][] = [
  [/rear|service gate/, ['CAM-11']],
  [/visitor parking/, ['CAM-06']],
  [/basement|\bb1\b/, ['CAM-05']],
  [/parking/, ['CAM-05', 'CAM-06']],
  [/club/, ['CAM-07']],
  [/pool|swim/, ['CAM-08']],
  [/children|play ?area|\bpark\b/, ['CAM-09']],
  [/perimeter|north wall|boundary/, ['CAM-12']],
  [/lobby|lobbies/, ['CAM-03', 'CAM-04', 'CAM-10']],
]

export function respond(input: string): AssistantResponse {
  const q = input.toLowerCase()
  const wantsTimeline = /timeline|history|activity log|activities for|activity for/.test(q)

  const camMatch = q.match(/cam(?:era)?[\s-]?0?(\d{1,2})\b/)
  const camera = camMatch ? getCamera(`CAM-${camMatch[1].padStart(2, '0')}`) : undefined
  if (camMatch && !camera) return { ...fallback(), summary: `There is no CAM-${camMatch[1].padStart(2, '0')}. Cameras are numbered CAM-01 to CAM-12.` }
  if (camera) return wantsTimeline ? cameraTimeline(camera) : cameraStatus([camera])

  const building = q.match(/\b(building|tower|block)\s+([a-d])\b/)
  if (building) {
    const letter = building[2].toUpperCase()
    const towerCam = DEMO_CAMERAS.find((c) => c.zone === 'lobby' && c.name.startsWith(`Tower ${letter}`))
    const asked = `${building[1][0].toUpperCase()}${building[1].slice(1)} ${letter}`
    if (!towerCam) return buildingWithoutCamera(asked)
    return wantsTimeline || /what|happen|activity/.test(q) ? cameraTimeline(towerCam, asked === `Tower ${letter}` ? undefined : asked) : cameraStatus([towerCam])
  }

  if (/parking/.test(q) && /incident|investigat|latest|what happened|alert/.test(q)) return latestParkingIncident()
  if (/(main|front) (entrance|gate)|entrance|main gate/.test(q) && !/rear/.test(q)) return mainEntrance()
  if (/unusual|anomal|suspicious|24 ?h|last 24|strange/.test(q)) return unusualActivity()
  if (/offline|down\b|not working|no signal|disconnected/.test(q)) return offlineCameras()

  for (const [pattern, ids] of LOCATION_KEYWORDS) {
    if (pattern.test(q)) {
      const cams = ids.map(cam)
      return wantsTimeline && cams.length === 1 ? cameraTimeline(cams[0]) : cameraStatus(cams)
    }
  }

  if (/summary|status|overview|how is|what.?s going on/.test(q)) return siteSummary()
  if (/alert|incident/.test(q)) return unusualActivity()
  if (/^\s*(hi|hello|hey|namaste)\b/.test(q)) {
    return {
      ...siteSummary(),
      summary: 'Hello! Here is a quick status of the site. You can also pick one of the suggested questions.',
    }
  }
  return fallback()
}

/** Plain-text version of a response, used for copying. */
export function responseToText(r: AssistantResponse) {
  const lines = [r.summary]
  if (r.observed.length) lines.push('', 'Observed:', ...r.observed.map((s) => `• ${s}`))
  if (r.interpretation.length) lines.push('', 'AI interpretation (simulated):', ...r.interpretation.map((s) => `• ${s}`))
  if (r.timeline?.length) lines.push('', 'Timeline:', ...r.timeline.map((t) => `• ${formatShortTime(t.timestamp)} ${t.title}`))
  lines.push('', `Confidence: ${r.confidence.level}${r.confidence.score !== null ? ` (${pct(r.confidence.score)})` : ''} — ${r.confidence.note}`)
  if (r.cameraIds.length) lines.push(`Cameras: ${r.cameraIds.join(', ')}`)
  if (r.incidentIds.length) lines.push(`Incidents: ${r.incidentIds.map(incidentLabel).join(', ')}`)
  return lines.join('\n')
}
