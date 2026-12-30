import { beforeEach, describe, expect, it } from 'vitest'

import { DEMO_ANOMALIES, DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { dashboardStore } from '@/features/dashboard/store'
import { AREAS, CONNECTIONS, PORTALS } from '@/features/environment-map/data/layout'
import { investigationStore } from '@/features/investigations/store'

import type { AuditEntry } from '../types'
import { memoryFromStores } from './fixture'
import { buildHeatmap } from './heatmap'
import { filterEnvironment, filterPatterns, filterTimeline } from './memory'
import { DEFAULT_FILTERS, patchMemoryParams, readMemoryParams } from './params'
import { assessUncertainty, CONFIDENCE_CAP, heuristicConfidence, median, MIN_HITS } from './patterns'
import { buildGrowth } from './timeline'
import { buildPolicyRegister, PATTERN_LIMITS } from './policy'
import { formatSpan } from './time'

const dashboardSnapshot = dashboardStore.getState()
const investigationSnapshot = investigationStore.getState()
beforeEach(() => {
  dashboardStore.setState(dashboardSnapshot)
  investigationStore.setState(investigationSnapshot)
})

const f = (patch: Partial<typeof DEFAULT_FILTERS> = {}) => ({ ...DEFAULT_FILTERS, ...patch })

describe('Environmental Memory comes from the simulated layout and camera records', () => {
  const { memory } = memoryFromStores()
  const kind = (k: string) => memory.environment.filter((i) => i.kind === k)

  it('lists every declared zone, camera, entrance and route exactly once', () => {
    expect(kind('zone')).toHaveLength(AREAS.length)
    expect(kind('camera')).toHaveLength(DEMO_CAMERAS.length)
    expect(kind('entrance')).toHaveLength(PORTALS.length)
    expect(kind('route')).toHaveLength(CONNECTIONS.length)
    expect(kind('relationship').length).toBeGreaterThan(0)
    expect(new Set(memory.environment.map((i) => i.id)).size).toBe(memory.environment.length)
  })

  it('only refers to cameras that exist, and labels each item declared or derived', () => {
    const ids = new Set(DEMO_CAMERAS.map((c) => c.id))
    for (const item of memory.environment) {
      for (const id of item.cameraIds) expect(ids.has(id)).toBe(true)
      expect(['declared', 'derived']).toContain(item.basis)
      expect(item.source.length).toBeGreaterThan(0)
    }
    expect(kind('relationship').every((i) => i.basis === 'derived' && i.cameraIds.length === 2)).toBe(true)
    expect(['zone', 'camera', 'entrance', 'route'].every((k) => kind(k).every((i) => i.basis === 'declared'))).toBe(true)
  })

  it('every relationship follows a declared route', () => {
    const routeLabels = new Set(CONNECTIONS.map((c) => c.label))
    for (const r of kind('relationship')) expect(routeLabels.has(r.facts[0].value.split(' (')[0])).toBe(true)
  })

  it('observation counts are real event counts at the related cameras', () => {
    const { entries } = memoryFromStores()
    const cam = kind('camera').find((i) => i.id === 'camera:CAM-06')!
    const mine = entries.filter((e) => e.camera?.id === 'CAM-06')
    expect(cam.observations).toBe(mine.length)
    expect(cam.lastObserved).toBe(Math.max(...mine.map((e) => e.event.timestamp)))
    const gate = kind('zone').find((i) => i.id === 'zone:main-gate')!
    expect(gate.observations).toBe(entries.filter((e) => e.camera?.id === 'CAM-01' || e.camera?.id === 'CAM-02').length)
  })

  it('routes and relationships have no observations and say why, instead of inventing any', () => {
    for (const i of [...kind('route'), ...kind('relationship')]) {
      expect(i.observations).toBe(0)
      expect(i.lastObserved).toBeUndefined()
      expect(i.observationNote).toMatch(/no |nothing/i)
    }
  })

  it('keeps access restrictions out of Environmental Memory (they belong to Security Policy Memory)', () => {
    const text = JSON.stringify(memory.environment)
    for (const area of AREAS.filter((a) => a.restricted)) {
      if (area.note) expect(text).not.toContain(area.note)
    }
    expect(text.toLowerCase()).not.toContain('restricted')
  })

  it('dates narrow the evidence but never remove declared facts', () => {
    const empty = memoryFromStores({ from: '2001-01-01', to: '2001-01-02' }).memory
    expect(empty.environment).toHaveLength(memory.environment.length)
    expect(empty.environment.every((i) => i.observations === 0 && i.lastObserved === undefined)).toBe(true)
    expect(empty.patterns).toEqual([])
    expect(empty.scoped).toEqual([])
    expect(empty.retained.count).toBe(memory.retained.count)
  })
})

describe('Activity patterns are counted from existing events, never invented', () => {
  const { entries, memory } = memoryFromStores()
  const recurring = memory.patterns.filter((p) => p.kind === 'recurring-activity')
  const byId = new Map(entries.map((e) => [e.event.id, e]))

  it('proposes exactly the (camera, type, title) groups seen at least MIN_HITS times', () => {
    const groups = new Map<string, number>()
    for (const e of entries) if (e.camera) groups.set(`${e.camera.id}|${e.event.type}|${e.event.title}`, (groups.get(`${e.camera.id}|${e.event.type}|${e.event.title}`) ?? 0) + 1)
    expect(recurring).toHaveLength([...groups.values()].filter((n) => n >= MIN_HITS).length)
    expect(recurring.length).toBeGreaterThan(0)
  })

  it('every supporting event exists once, at that camera, with that title and type', () => {
    for (const p of recurring) {
      expect(p.evidenceEventIds.length).toBe(p.observations)
      expect(p.observations).toBeGreaterThanOrEqual(MIN_HITS)
      expect(new Set(p.evidenceEventIds).size).toBe(p.evidenceEventIds.length)
      for (const id of p.evidenceEventIds) {
        const e = byId.get(id)
        expect(e).toBeDefined()
        expect(e!.camera?.id).toBe(p.cameraId)
        expect(e!.event.type).toBe(p.eventType)
        expect(p.statement).toContain(e!.event.title)
      }
      const times = p.evidenceEventIds.map((id) => byId.get(id)!.event.timestamp)
      expect(p.firstObserved).toBe(Math.min(...times))
      expect(p.lastObserved).toBe(Math.max(...times))
    }
    expect(new Set(memory.patterns.map((p) => p.id)).size).toBe(memory.patterns.length)
  })

  it('shows confidence, evidence source, last observed and uncertainty on every pattern', () => {
    for (const p of memory.patterns) {
      expect(p.confidence).toBeGreaterThan(0)
      expect(p.confidence).toBeLessThanOrEqual(1)
      expect(p.evidenceSource.label.length).toBeGreaterThan(0)
      expect(p.evidenceSource.detail.length).toBeGreaterThan(0)
      expect(p.lastObserved).toBeTypeOf('number')
      expect(['low', 'medium', 'high']).toContain(p.uncertainty.level)
      expect(p.uncertainty.reasons.length).toBeGreaterThan(1)
      expect(p.uncertainty.reasons.join(' ')).toMatch(/simulated/i)
      expect(p.rule.length).toBeGreaterThan(20)
    }
  })

  it('heuristic confidence is explainable, monotonic and capped', () => {
    expect(heuristicConfidence(4, 0)).toBe(0.38)
    expect(heuristicConfidence(10, 90)).toBe(CONFIDENCE_CAP)
    expect(heuristicConfidence(100, 1000)).toBe(CONFIDENCE_CAP)
    expect(heuristicConfidence(8, 60)).toBeGreaterThan(heuristicConfidence(5, 60))
    expect(heuristicConfidence(6, 80)).toBeGreaterThan(heuristicConfidence(6, 20))
    for (const p of recurring) expect(p.confidence).toBeLessThanOrEqual(CONFIDENCE_CAP)
    expect(recurring.every((p) => p.confidenceBasis === 'heuristic')).toBe(true)
  })

  it('states honestly that a short window cannot show daily or weekly routines', () => {
    expect(memory.retained.minutes).toBeLessThan(24 * 60)
    for (const p of memory.patterns) expect(p.uncertainty.reasons.join(' ')).toMatch(/daily or weekly/)
    const low = assessUncertainty({ basis: 'heuristic', observations: 12, spanMinutes: 600, windowMinutes: 96 * 60, cameraOffline: false, cameraId: 'CAM-01' })
    expect(low.level).toBe('low')
    expect(low.reasons.join(' ')).not.toMatch(/daily or weekly/)
    expect(assessUncertainty({ basis: 'heuristic', observations: 4, spanMinutes: 100, windowMinutes: 100, cameraOffline: false, cameraId: 'CAM-01' }).level).toBe('high')
    expect(assessUncertainty({ basis: 'heuristic', observations: 8, spanMinutes: 60, windowMinutes: 100, cameraOffline: false, cameraId: 'CAM-01' }).level).toBe('medium')
    expect(assessUncertainty({ basis: 'heuristic', observations: 8, spanMinutes: 60, windowMinutes: 100, cameraOffline: true, cameraId: 'CAM-11' }).reasons.join(' ')).toContain('CAM-11 is offline')
  })

  it('seeded insights reuse the shipped anomalies, linked to existing events and cases', () => {
    const seeded = memory.patterns.filter((p) => p.kind === 'seeded-insight')
    expect(seeded.map((p) => p.id).sort()).toEqual(['ins:anm-1', 'ins:anm-2', 'ins:anm-3'])
    for (const p of seeded) {
      const anomaly = DEMO_ANOMALIES.find((a) => `ins:${a.id}` === p.id)!
      expect(p.confidence).toBe(anomaly.confidence)
      expect(p.confidenceBasis).toBe('seeded')
      expect(p.title).toBe(anomaly.title)
      expect(p.evidenceSource.label).toMatch(/simulated/i)
      expect(p.uncertainty.level).toBe('high')
      expect(p.uncertainty.reasons[0]).toMatch(/seeded value/)
      expect(p.investigationId).toMatch(/^INV-/)
      expect(byId.has(p.evidenceEventIds[0])).toBe(true)
      expect(p.lastObserved).toBe(byId.get(p.evidenceEventIds[0])!.event.timestamp)
    }
    expect(seeded.find((p) => p.id === 'ins:anm-1')).toMatchObject({ cameraId: 'CAM-06', investigationId: 'INV-2041', evidenceEventIds: ['evt-002'] })
  })

  it('a seeded insight drops out when its evidence is outside the selected dates', () => {
    expect(memoryFromStores({ from: '2001-01-01', to: '2001-01-02' }).memory.patterns).toEqual([])
  })

  it('flags security-relevant patterns with reasons, and leaves ordinary ones alone', () => {
    for (const p of memory.patterns) expect(p.securityRelevance.relevant).toBe(p.securityRelevance.reasons.length > 0)
    expect(memory.patterns.filter((p) => p.kind === 'seeded-insight').every((p) => p.securityRelevance.relevant)).toBe(true)
    // CAM-05 is in restricted basement parking; CAM-01 covers the main-gate entrance
    const restricted = recurring.find((p) => p.cameraId === 'CAM-05')
    const entrance = recurring.find((p) => p.cameraId === 'CAM-01')
    expect(restricted?.securityRelevance.reasons.join(' ')).toMatch(/restricted zone \(Basement parking P1\)/)
    expect(entrance?.securityRelevance.reasons.join(' ')).toMatch(/entrance or exit/)
    // CAM-11 has only 3 sightings of anything, so the threshold correctly yields no pattern for it
    expect(recurring.some((p) => p.cameraId === 'CAM-11')).toBe(false)
    expect(memory.patterns.some((p) => !p.securityRelevance.relevant)).toBe(true)
    expect(memory.patterns.some((p) => p.securityRelevance.relevant)).toBe(true)
  })

  it('narrowing the dates recomputes patterns from fewer events', () => {
    const latest = memory.retained.latest as number
    const d = new Date(latest)
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const narrow = memoryFromStores({ from: day, to: day }).memory
    expect(narrow.scoped.length).toBeLessThanOrEqual(memory.scoped.length)
    expect(narrow.patterns.length).toBeLessThanOrEqual(memory.patterns.length)
  })
})

describe('heatmap by zone, hour and event type', () => {
  const { memory } = memoryFromStores()
  it('counts existing events and separates those with no zone', () => {
    const all = buildHeatmap(memory.scoped, 'all')
    expect(all.total + all.unplaced).toBe(memory.scoped.length)
    expect(all.cells.reduce((n, c) => n + c.count, 0)).toBe(all.total)
    expect(all.cells).toHaveLength(5 * 24)
    expect(all.max).toBeGreaterThan(0)
    const alerts = buildHeatmap(memory.scoped, 'alert')
    expect(alerts.total + alerts.unplaced).toBe(memory.scoped.filter((e) => e.event.type === 'alert').length)
  })
})

describe('Memory Timeline', () => {
  const { memory } = memoryFromStores()
  it('is newest first, built only from existing records', () => {
    for (let i = 1; i < memory.timeline.length; i++) expect(memory.timeline[i - 1].at).toBeGreaterThanOrEqual(memory.timeline[i].at)
    const ids = new Set(DEMO_CAMERAS.map((c) => c.id))
    for (const t of memory.timeline) if (t.cameraId) expect(ids.has(t.cameraId)).toBe(true)
    expect(new Set(memory.timeline.map((t) => t.id)).size).toBe(memory.timeline.length)
  })

  it('records the first evidence at each camera that has events', () => {
    const evidence = memory.timeline.filter((t) => t.kind === 'evidence')
    const camerasWithEvents = new Set(memory.scoped.filter((e) => e.camera).map((e) => e.camera!.id))
    expect(evidence.map((t) => t.cameraId).sort()).toEqual([...camerasWithEvents].sort())
    for (const t of evidence) {
      const first = Math.min(...memory.scoped.filter((e) => e.camera?.id === t.cameraId).map((e) => e.event.timestamp))
      expect(t.at).toBe(first)
    }
  })

  it('places each pattern at the sighting that reached the threshold, and notes lost coverage', () => {
    const p = memory.patterns.find((x) => x.kind === 'recurring-activity')!
    const entry = memory.timeline.find((t) => t.id === `pattern:${p.id}`)!
    const nth = memory.scoped.find((e) => e.event.id === p.evidenceEventIds[MIN_HITS - 1])!
    expect(entry.at).toBe(nth.event.timestamp)
    const cam11 = memory.timeline.find((t) => t.id === 'coverage:CAM-11')!
    expect(cam11.at).toBe(DEMO_CAMERAS.find((c) => c.id === 'CAM-11')!.lastSeen)
  })

  it('shows operator decisions made on this page', () => {
    const audit: AuditEntry[] = [{ id: 'a1', patternId: 'pat:x', patternTitle: 'X', action: 'approve', at: Date.now(), authorised: true, cameraId: 'CAM-01', zone: 'entry' }]
    const withReview = memoryFromStores({ audit }).memory
    const r = withReview.timeline.find((t) => t.kind === 'review')!
    expect(r.title).toContain('Operator approved')
    expect(r.detail).toContain('Explicitly authorised')
  })

  it('builds a cumulative growth series that never goes down', () => {
    const growth = buildGrowth(memory.timeline)
    expect(growth.length).toBeGreaterThan(0)
    for (let i = 1; i < growth.length; i++) {
      expect(growth[i].cameras).toBeGreaterThanOrEqual(growth[i - 1].cameras)
      expect(growth[i].patterns).toBeGreaterThanOrEqual(growth[i - 1].patterns)
    }
    const last = growth[growth.length - 1]
    expect(last.cameras).toBe(memory.timeline.filter((t) => t.kind === 'evidence').length)
    expect(last.patterns).toBe(memory.timeline.filter((t) => t.kind === 'pattern').length)
  })
})

describe('search and filters', () => {
  const { memory } = memoryFromStores()
  it('filters environment items by camera, zone, type and text', () => {
    const cam = filterEnvironment(memory.environment, f({ camera: 'CAM-06' }))
    expect(cam.length).toBeGreaterThan(0)
    expect(cam.every((i) => i.cameraIds.includes('CAM-06'))).toBe(true)
    expect(filterEnvironment(memory.environment, f({ zone: 'parking' })).every((i) => i.zones.includes('parking'))).toBe(true)
    expect(filterEnvironment(memory.environment, f({ type: 'entrance' }))).toHaveLength(PORTALS.length)
    expect(filterEnvironment(memory.environment, f({ type: 'recurring-activity' }))).toHaveLength(memory.environment.length) // not an environment type: ignored
    expect(filterEnvironment(memory.environment, f({ query: 'basement ramp' })).length).toBeGreaterThan(0)
    expect(filterEnvironment(memory.environment, f({ query: 'zzz-nothing' }))).toEqual([])
  })

  it('filters patterns by camera, zone, kind, review status and text', () => {
    const none = {}
    expect(filterPatterns(memory.patterns, f({ type: 'seeded-insight' }), none)).toHaveLength(3)
    expect(filterPatterns(memory.patterns, f({ camera: 'CAM-06' }), none).every((p) => p.cameraId === 'CAM-06')).toBe(true)
    expect(filterPatterns(memory.patterns, f({ zone: 'perimeter' }), none).every((p) => p.zone === 'perimeter')).toBe(true)
    expect(filterPatterns(memory.patterns, f({ query: 'loitering' }), none).map((p) => p.id)).toContain('ins:anm-1')
    const reviews = { 'ins:anm-1': { status: 'approved' as const, decidedAt: 1, authorised: true } }
    expect(filterPatterns(memory.patterns, f({ status: 'approved' }), reviews).map((p) => p.id)).toEqual(['ins:anm-1'])
    expect(filterPatterns(memory.patterns, f({ status: 'proposed' }), reviews).map((p) => p.id)).not.toContain('ins:anm-1')
  })

  it('filters the timeline by kind, camera and zone', () => {
    expect(filterTimeline(memory.timeline, f({ type: 'coverage' })).every((t) => t.kind === 'coverage')).toBe(true)
    expect(filterTimeline(memory.timeline, f({ camera: 'CAM-11' })).every((t) => t.cameraId === 'CAM-11')).toBe(true)
    expect(filterTimeline(memory.timeline, f({ zone: 'entry' })).every((t) => t.zone === 'entry')).toBe(true)
  })
})

describe('Security Policy Memory is a separate, read-only register', () => {
  it('lists restricted zones from the layout and existing safeguards, all frozen', () => {
    const register = buildPolicyRegister(AREAS)
    expect(register.restrictedZones).toHaveLength(AREAS.filter((a) => a.restricted).length)
    expect(register.restrictedZones.map((z) => z.statement)).toContain('Service and staff vehicles only.')
    expect(register.safeguards.length).toBeGreaterThanOrEqual(4)
    expect(Object.isFrozen(register.safeguards)).toBe(true)
    expect(Object.isFrozen(PATTERN_LIMITS)).toBe(true)
    expect(() => (register.safeguards as unknown as { push: (x: unknown) => void }).push({})).toThrow()
    expect(PATTERN_LIMITS.mayNot.join(' ')).toMatch(/permissions/)
    expect(AREAS.filter((a) => a.restricted)).toHaveLength(3) // building the register leaves the layout alone
  })
})

describe('params and formatting', () => {
  it('validates and round-trips URL state', () => {
    expect(readMemoryParams(new URLSearchParams('tab=nope&camera=CAM-99&zone=x&status=y&from=bad'))).toMatchObject({ tab: 'environment', filters: { camera: 'all', zone: 'all', status: 'all', from: '' } })
    const next = patchMemoryParams(new URLSearchParams(), { tab: 'patterns', camera: 'CAM-06', type: 'seeded-insight', patternId: 'ins:anm-1' })
    expect(next.toString()).toBe('tab=patterns&camera=CAM-06&type=seeded-insight&pattern=ins%3Aanm-1')
    expect(readMemoryParams(next)).toMatchObject({ tab: 'patterns', patternId: 'ins:anm-1', filters: { camera: 'CAM-06', type: 'seeded-insight' } })
    // a memory type only makes sense on its own tab, so switching tabs clears it
    const switched = patchMemoryParams(next, { tab: 'timeline' })
    expect(switched.has('type')).toBe(false)
    expect(switched.has('pattern')).toBe(false)
    expect(switched.get('camera')).toBe('CAM-06')
  })

  it('formats spans and medians', () => {
    expect(formatSpan(0.2)).toBe('under a minute')
    expect(formatSpan(45)).toBe('45 min')
    expect(formatSpan(158)).toBe('2 h 38 min')
    expect(formatSpan(120)).toBe('2 h')
    expect(median([1, 9, 3])).toBe(3)
    expect(median([1, 3, 5, 9])).toBe(4)
    expect(median([])).toBe(0)
  })
})
