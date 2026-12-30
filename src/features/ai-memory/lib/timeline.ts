import { incidentLabel } from '@/features/assistant/lib/incidents'
import type { Camera } from '@/features/dashboard/types'
import type { HistoryEntry } from '@/features/event-history/types'

import type { AuditEntry, Pattern, TimelineEntry } from '../types'
import { MIN_HITS } from './patterns'
import { hm } from './time'

const ACTION_LABEL = { approve: 'approved', reject: 'rejected', correct: 'corrected', reset: 'returned to proposed' } as const

/**
 * How memory builds up over the retained records: when a camera first has evidence,
 * when a pattern's sightings reached the proposal threshold, when a seeded insight's
 * linked event happened, where coverage was lost, and what operators decided.
 * Every entry points at an existing record.
 */
export function buildTimeline(input: {
  scoped: HistoryEntry[]
  cameras: Camera[]
  patterns: Pattern[]
  audit: AuditEntry[]
  from?: number
  to?: number
}): TimelineEntry[] {
  const { scoped, cameras, patterns, audit } = input
  const byId = new Map(scoped.map((e) => [e.event.id, e]))
  const entries: TimelineEntry[] = []

  // First record at each camera
  const earliest = new Map<string, HistoryEntry>()
  const counts = new Map<string, number>()
  for (const e of scoped) {
    if (!e.camera) continue
    counts.set(e.camera.id, (counts.get(e.camera.id) ?? 0) + 1)
    const prev = earliest.get(e.camera.id)
    if (!prev || e.event.timestamp < prev.event.timestamp) earliest.set(e.camera.id, e)
  }
  for (const [cameraId, e] of earliest) {
    entries.push({
      id: `evidence:${cameraId}`,
      at: e.event.timestamp,
      kind: 'evidence',
      title: `First record at ${cameraId} · ${e.camera?.name}`,
      detail: `Earliest of ${counts.get(cameraId)} events in the selected dates: “${e.event.title}”.`,
      cameraId,
      zone: e.zone,
      link: { to: `/events?event=${e.event.id}`, label: incidentLabel(e.event.id) },
    })
  }

  // Patterns becoming visible, and seeded insights
  for (const p of patterns) {
    if (p.kind === 'recurring-activity') {
      const at = byId.get(p.evidenceEventIds[MIN_HITS - 1])?.event.timestamp
      if (at === undefined) continue
      entries.push({
        id: `pattern:${p.id}`,
        at,
        kind: 'pattern',
        title: `Pattern visible: ${p.title}`,
        detail: `The ${MIN_HITS}th sighting at ${hm(at)} reached the proposal threshold. ${p.observations} sightings in total.`,
        cameraId: p.cameraId,
        zone: p.zone,
      })
    } else if (p.lastObserved !== undefined) {
      entries.push({
        id: `insight:${p.id}`,
        at: p.lastObserved,
        kind: 'insight',
        title: `Seeded insight evidenced: ${p.title}`,
        detail: `Linked event ${incidentLabel(p.evidenceEventIds[0])}${p.investigationId ? ` and investigation ${p.investigationId}` : ''}.`,
        cameraId: p.cameraId,
        zone: p.zone,
        link: p.investigationId ? { to: `/investigations/${p.investigationId}`, label: p.investigationId } : undefined,
      })
    }
  }

  // Coverage lost: an offline camera's last received frame
  for (const camera of cameras) {
    if (camera.status !== 'offline' || camera.lastSeen === undefined) continue
    if ((input.from !== undefined && camera.lastSeen < input.from) || (input.to !== undefined && camera.lastSeen > input.to)) continue
    entries.push({
      id: `coverage:${camera.id}`,
      at: camera.lastSeen,
      kind: 'coverage',
      title: `Coverage lost at ${camera.id} · ${camera.name}`,
      detail: 'Last frame received. Nothing can be learned about this camera after this point.',
      cameraId: camera.id,
      zone: camera.zone,
      link: { to: `/cameras/${camera.id}`, label: camera.id },
    })
  }

  // Operator decisions made on this page
  const zoneOf = new Map(cameras.map((c) => [c.id, c.zone]))
  for (const a of audit) {
    entries.push({
      id: `review:${a.id}`,
      at: a.at,
      kind: 'review',
      title: `Operator ${ACTION_LABEL[a.action]}: ${a.patternTitle}`,
      detail: `${a.authorised ? 'Explicitly authorised. ' : ''}${a.note ? `Note: ${a.note}` : 'No note.'}`,
      cameraId: a.cameraId,
      zone: zoneOf.get(a.cameraId) ?? a.zone,
    })
  }
  return entries.sort((x, y) => y.at - x.at || x.id.localeCompare(y.id))
}

export interface GrowthPoint {
  at: number
  cameras: number
  patterns: number
}

/** Cumulative count of cameras with evidence and patterns visible, one point per change, oldest first. */
export function buildGrowth(timeline: TimelineEntry[]): GrowthPoint[] {
  const steps = timeline
    .filter((t) => t.kind === 'evidence' || t.kind === 'pattern')
    .sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
  let cameras = 0
  let patterns = 0
  return steps.map((t) => {
    if (t.kind === 'evidence') cameras += 1
    else patterns += 1
    return { at: t.at, cameras, patterns }
  })
}
