/**
 * SIMULATED ASSISTANT
 * Keyword-matched, scripted replies built from the dashboard's demo data.
 * There is no language model or AI service behind this.
 */
import { DEMO_CAMERAS, DEMO_SOCIETY, DETECTION_LABELS } from '@/features/dashboard/data/demo-data'
import { dashboardStore, selectOpenAlerts } from '@/features/dashboard/store'
import type { DetectionCategory } from '@/features/dashboard/types'
import { formatNumber } from '@/lib/format'

export const SUGGESTED_PROMPTS = [
  'Give me a status summary',
  'Which cameras are offline?',
  'Show unacknowledged alerts',
  'What is happening at the main gate?',
]

const CAMERA_KEYWORDS: [RegExp, string[]][] = [
  [/main gate|gate|entry|entrance/, ['CAM-01', 'CAM-02']],
  [/rear|service/, ['CAM-11']],
  [/tower a/, ['CAM-03']],
  [/tower b/, ['CAM-04']],
  [/tower c/, ['CAM-10']],
  [/lobby|lobbies/, ['CAM-03', 'CAM-04', 'CAM-10']],
  [/basement|b1/, ['CAM-05']],
  [/visitor parking/, ['CAM-06']],
  [/parking/, ['CAM-05', 'CAM-06']],
  [/club/, ['CAM-07']],
  [/pool|swim/, ['CAM-08']],
  [/park|play|child/, ['CAM-09']],
  [/perimeter|wall|boundary/, ['CAM-12']],
]

function describeCamera(id: string) {
  const c = DEMO_CAMERAS.find((cam) => cam.id === id)
  if (!c) return ''
  if (c.status === 'offline') return `• ${c.name} (${c.id}) is offline — no signal.`
  const detections = c.detections.map((d) => d.label).join(', ') || 'nothing notable'
  return `• ${c.name} (${c.id}) is ${c.status === 'alert' ? 'flagging an alert' : 'online'}: ${c.peopleInView} people, ${c.vehiclesInView} vehicles in view; detections: ${detections}.`
}

export function getDemoReply(input: string): string {
  const q = input.toLowerCase()
  const state = dashboardStore.getState()
  const alerts = selectOpenAlerts(state.events)
  const offline = DEMO_CAMERAS.filter((c) => c.status === 'offline')

  const camMatch = q.match(/cam[\s-]?(\d{1,2})/)
  if (camMatch) {
    const id = `CAM-${camMatch[1].padStart(2, '0')}`
    return describeCamera(id) || `There is no ${id} in this demo — cameras are CAM-01 to CAM-12.`
  }

  if (/offline|down|not working|signal/.test(q)) {
    return offline.length
      ? `${offline.length} camera is offline:\n${offline.map((c) => describeCamera(c.id)).join('\n')}`
      : 'All cameras are online.'
  }

  if (/alert|incident|unack|pending|review/.test(q)) {
    if (!alerts.length) return 'There are no unacknowledged alerts right now.'
    const lines = alerts.map((a) => {
      const cam = DEMO_CAMERAS.find((c) => c.id === a.cameraId)
      return `• [${a.severity}] ${a.title} — ${cam?.name ?? 'System'}`
    })
    return `${alerts.length} alert${alerts.length > 1 ? 's' : ''} awaiting review:\n${lines.join('\n')}`
  }

  if (/detect|count|people|vehicle|deliver|how many/.test(q)) {
    const lines = (Object.entries(state.detectionCounts) as [DetectionCategory, number][]).map(
      ([k, n]) => `• ${DETECTION_LABELS[k]}: ${formatNumber(n)}`,
    )
    return `Detections since midnight:\n${lines.join('\n')}`
  }

  for (const [pattern, ids] of CAMERA_KEYWORDS) {
    if (pattern.test(q)) return ids.map(describeCamera).join('\n')
  }

  if (/summary|status|overview|today|what.*happen/.test(q)) {
    const online = DEMO_CAMERAS.length - offline.length
    const total = Object.values(state.detectionCounts).reduce((s, n) => s + n, 0)
    return [
      `${DEMO_SOCIETY.name} status:`,
      `• Cameras: ${online}/${DEMO_CAMERAS.length} online${offline.length ? ` (${offline.map((c) => c.name).join(', ')} offline)` : ''}`,
      `• Alerts awaiting review: ${alerts.length}`,
      `• AI detections today: ${formatNumber(total)}`,
    ].join('\n')
  }

  if (/^(hi|hello|hey|namaste)\b/.test(q)) {
    return 'Hello! Ask me about cameras, alerts, or today’s detections.'
  }

  return 'I can only answer a few scripted questions in this demo — try asking about offline cameras, alerts, detections, or a location such as the pool or main gate.'
}
