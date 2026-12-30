import type { Anomaly, Camera } from '@/features/dashboard/types'
import { EVENT_META } from '@/features/dashboard/lib/presentation'
import { areaOfCamera } from '@/features/environment-map/lib/coverage'
import type { MapArea, MapPortal } from '@/features/environment-map/types'
import type { HistoryEntry } from '@/features/event-history/types'
import type { HealthLevel } from '@/features/cameras/types'

import type { Pattern, SecurityRelevance, Uncertainty } from '../types'
import { formatSpan, hm, slug } from './time'

/** A title must be recorded at least this many times at one camera to be proposed as a pattern. */
export const MIN_HITS = 4
/** Heuristic confidence never exceeds this: the evidence is a single short window of simulated records. */
export const CONFIDENCE_CAP = 0.85

const round2 = (n: number) => Math.round(n * 100) / 100

/**
 * Transparent counting heuristic, NOT a model probability:
 * a base of 0.20, up to +0.45 for how many times it was seen (full at 10) and
 * up to +0.25 for how long the sightings are spread (full at 90 minutes).
 */
export function heuristicConfidence(observations: number, spanMinutes: number): number {
  const count = Math.min(1, observations / 10)
  const spread = Math.min(1, Math.max(0, spanMinutes) / 90)
  return Math.min(CONFIDENCE_CAP, round2(0.2 + 0.45 * count + 0.25 * spread))
}

export const CONFIDENCE_RULE = `Counting heuristic: 0.20 base, plus up to 0.45 for the number of sightings (full at 10) and up to 0.25 for how long they are spread (full at 90 minutes), capped at ${CONFIDENCE_CAP}. It is not a model probability.`

export const median = (values: number[]) => {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export interface UncertaintyInput {
  basis: 'heuristic' | 'seeded'
  observations: number
  spanMinutes: number
  /** Length of all records the platform retains, in minutes */
  windowMinutes: number
  cameraOffline: boolean
  cameraId: string
}

/** Why a pattern might be wrong, in words, with an overall level. */
export function assessUncertainty(i: UncertaintyInput): Uncertainty {
  const reasons: string[] = []
  if (i.basis === 'seeded') {
    reasons.push('The confidence is a seeded value shipped with the demo. It is not calculated or verified here.')
    reasons.push(`It is linked to ${i.observations === 1 ? 'a single event' : `${i.observations} events`} in the existing records.`)
  } else {
    reasons.push(`Based on ${i.observations} events over ${formatSpan(i.spanMinutes)}.`)
  }
  if (i.windowMinutes < 24 * 60) {
    reasons.push(`The platform retains only ${formatSpan(i.windowMinutes)} of records, so this cannot show whether the activity repeats daily or weekly.`)
  }
  if (i.cameraOffline) reasons.push(`${i.cameraId} is offline, so recent activity there may be missing.`)
  reasons.push('Built from simulated events only. No camera observed any of it.')
  if (i.basis === 'heuristic') reasons.push('The score is a counting heuristic, not a trained model.')

  let level: Uncertainty['level']
  if (i.basis === 'seeded') level = i.observations <= 1 ? 'high' : 'medium'
  else if (i.observations < 6 || i.spanMinutes < 45) level = 'high'
  else if (i.windowMinutes >= 72 * 60 && i.observations >= 10) level = 'low'
  else level = 'medium'
  return { level, reasons }
}

export interface SecurityContext {
  cameras: Camera[]
  areas: MapArea[]
  portals: MapPortal[]
  getHealth: (cameraId: string) => { level: HealthLevel }
}

/**
 * A pattern is security-relevant when it touches something a security team would care about.
 * Decisions on such patterns need explicit human authorisation. This changes nothing else:
 * approving or rejecting any pattern only updates this page's own review record.
 */
export function assessSecurityRelevance(
  input: { cameraId: string; evidence: HistoryEntry[]; seededSeverity?: string },
  ctx: SecurityContext,
): SecurityRelevance {
  const reasons: string[] = []
  const camera = ctx.cameras.find((c) => c.id === input.cameraId)
  if (input.evidence.some((e) => e.event.type === 'alert')) reasons.push('Based on an alert')
  if (input.evidence.some((e) => e.event.severity === 'high' || e.event.severity === 'medium') || input.seededSeverity === 'high' || input.seededSeverity === 'medium') {
    reasons.push('Includes high- or medium-severity activity')
  }
  const area = camera ? areaOfCamera(camera, ctx.areas) : undefined
  if (area?.restricted) reasons.push(`In a restricted zone (${area.label})`)
  const portal = ctx.portals.find((p) => p.cameraId === input.cameraId)
  if (portal) reasons.push(`Camera covers an entrance or exit (${portal.label})`)
  if (ctx.getHealth(input.cameraId).level === 'critical') reasons.push('Camera health is critical')
  return { relevant: reasons.length > 0, reasons }
}

export interface PatternContext extends SecurityContext {
  /** Existing events inside the selected dates */
  scoped: HistoryEntry[]
  /** Length of all retained records, minutes */
  windowMinutes: number
  anomalies: Anomaly[]
  /** Investigation seeds, to link a seeded insight to an existing case and event */
  seeds: { id: string; primaryEventId: string; anomalyId?: string }[]
}

const TYPE_LABEL = (type: HistoryEntry['event']['type']) => EVENT_META[type].label.toLowerCase()

/** Recurring-activity patterns: the same event title recorded at least MIN_HITS times at one camera. */
function recurringPatterns(ctx: PatternContext): Pattern[] {
  const groups = new Map<string, HistoryEntry[]>()
  for (const entry of ctx.scoped) {
    if (!entry.camera) continue
    const key = `${entry.camera.id}|${entry.event.type}|${entry.event.title}`
    const list = groups.get(key) ?? []
    list.push(entry)
    groups.set(key, list)
  }
  const patterns: Pattern[] = []
  for (const list of groups.values()) {
    if (list.length < MIN_HITS) continue
    const events = [...list].sort((a, b) => a.event.timestamp - b.event.timestamp)
    const camera = events[0].camera as Camera
    const first = events[0].event.timestamp
    const last = events[events.length - 1].event.timestamp
    const spanMinutes = (last - first) / 60_000
    const gaps = events.slice(1).map((e, i) => (e.event.timestamp - events[i].event.timestamp) / 60_000)
    const gap = median(gaps)
    const n = events.length
    const type = events[0].event.type
    const title = events[0].event.title
    const health = ctx.getHealth(camera.id).level
    patterns.push({
      id: `pat:${camera.id}:${type}:${slug(title)}`,
      kind: 'recurring-activity',
      title: `${title} recurs at ${camera.name}`,
      statement: `“${title}” (${TYPE_LABEL(type)}) was recorded ${n} times at ${camera.id} · ${camera.name} between ${hm(first)} and ${hm(last)}${gap >= 1 ? `, about every ${formatSpan(gap)}` : ''}.`,
      cameraId: camera.id,
      zone: camera.zone,
      eventType: type,
      timeBand: hm(first) === hm(last) ? hm(first) : `${hm(first)}–${hm(last)}`,
      evidenceEventIds: events.map((e) => e.event.id),
      observations: n,
      firstObserved: first,
      lastObserved: last,
      confidence: heuristicConfidence(n, spanMinutes),
      confidenceBasis: 'heuristic',
      uncertainty: assessUncertainty({ basis: 'heuristic', observations: n, spanMinutes, windowMinutes: ctx.windowMinutes, cameraOffline: camera.status === 'offline', cameraId: camera.id }),
      evidenceSource: { label: 'Event History records', detail: `${n} existing events at ${camera.id}, IDs listed below` },
      rule: `Proposed because the same event title was recorded at least ${MIN_HITS} times at one camera within the selected dates. Nothing else is inferred.`,
      health,
      securityRelevance: assessSecurityRelevance({ cameraId: camera.id, evidence: events }, ctx),
    })
  }
  return patterns
}

/** Seeded insights: the demo's shipped AI anomalies, tied to the existing event and case they point at. */
function seededPatterns(ctx: PatternContext): Pattern[] {
  const byId = new Map(ctx.scoped.map((e) => [e.event.id, e]))
  const patterns: Pattern[] = []
  for (const anomaly of ctx.anomalies) {
    const camera = ctx.cameras.find((c) => c.id === anomaly.cameraId)
    const seed = ctx.seeds.find((s) => s.anomalyId === anomaly.id)
    const linked = seed ? byId.get(seed.primaryEventId) : undefined
    if (!camera || !linked) continue // no existing event in the selected dates to stand on
    const at = linked.event.timestamp
    patterns.push({
      id: `ins:${anomaly.id}`,
      kind: 'seeded-insight',
      title: anomaly.title,
      statement: anomaly.detail,
      cameraId: camera.id,
      zone: camera.zone,
      eventType: linked.event.type,
      timeBand: hm(at),
      evidenceEventIds: [linked.event.id],
      observations: 1,
      firstObserved: at,
      lastObserved: at,
      confidence: anomaly.confidence,
      confidenceBasis: 'seeded',
      uncertainty: assessUncertainty({ basis: 'seeded', observations: 1, spanMinutes: 0, windowMinutes: ctx.windowMinutes, cameraOffline: camera.status === 'offline', cameraId: camera.id }),
      evidenceSource: { label: 'Seeded AI insight (simulated)', detail: `Linked to ${linked.event.id}${seed ? ` and investigation ${seed.id}` : ''}` },
      rule: 'Shipped with the demo as a simulated AI insight. This page links it to the existing event and investigation it refers to; it does not recompute it.',
      severity: anomaly.severity,
      health: ctx.getHealth(camera.id).level,
      securityRelevance: assessSecurityRelevance({ cameraId: camera.id, evidence: [linked], seededSeverity: anomaly.severity }, ctx),
      investigationId: seed?.id,
    })
  }
  return patterns
}

export function derivePatterns(ctx: PatternContext): Pattern[] {
  return [...seededPatterns(ctx), ...recurringPatterns(ctx)].sort(
    (a, b) => b.confidence - a.confidence || b.observations - a.observations || a.id.localeCompare(b.id),
  )
}
