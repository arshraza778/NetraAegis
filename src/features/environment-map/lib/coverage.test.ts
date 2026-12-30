import { describe, expect, it } from 'vitest'

import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'

import { AREAS, CONNECTIONS, PORTALS } from '../data/layout'
import type { MapFilters } from '../types'
import { DEFAULT_FILTERS, filtersAreDefault, normaliseFilters } from './filters'
import { areaOfCamera, countByStatus, isCameraShown, neighboursOf, portalsOfCamera, summariseCoverage } from './coverage'
import { isSameSelection, parseSelection, serialiseSelection } from './selection'

const area = (id: string) => AREAS.find((a) => a.id === id)!
const camera = (id: string) => DEMO_CAMERAS.find((c) => c.id === id)!

describe('coverage summaries', () => {
  it('finds the area each camera stands in', () => {
    expect(areaOfCamera(camera('CAM-03'), AREAS)?.id).toBe('tower-a')
    expect(areaOfCamera(camera('CAM-12'), AREAS)?.id).toBe('north-perimeter')
  })

  it('flags an area whose only camera is offline as a coverage gap', () => {
    expect(summariseCoverage(area('rear-gate'), DEMO_CAMERAS)).toMatchObject({ state: 'gap', total: 1, connected: 0 })
  })

  it('counts alerting cameras as live coverage', () => {
    expect(summariseCoverage(area('visitor-parking'), DEMO_CAMERAS).state).toBe('live')
  })

  it('reports an area with several cameras', () => {
    expect(summariseCoverage(area('main-gate'), DEMO_CAMERAS)).toMatchObject({ state: 'live', total: 2, connected: 2 })
  })

  it('lists connected areas in both directions', () => {
    const fromGate = neighboursOf('main-gate', CONNECTIONS, AREAS).map((n) => n.area.id)
    expect(fromGate).toEqual(expect.arrayContaining(['basement-p1', 'visitor-parking', 'childrens-park']))
    const toGate = neighboursOf('basement-p1', CONNECTIONS, AREAS).map((n) => n.area.id)
    expect(toGate).toContain('main-gate')
  })

  it('links entrances and exits to their covering cameras', () => {
    expect(portalsOfCamera('CAM-01', PORTALS).map((p) => p.kind)).toEqual(['entrance'])
    expect(portalsOfCamera('CAM-02', PORTALS).map((p) => p.kind)).toEqual(['exit'])
    expect(portalsOfCamera('CAM-05', PORTALS)).toEqual([])
  })

  it('counts cameras by status from the shared records', () => {
    const counts = countByStatus(DEMO_CAMERAS)
    expect(counts.online + counts.alert + counts.offline).toBe(12)
    expect(counts).toEqual({ online: 9, alert: 2, offline: 1 })
  })
})

describe('filters', () => {
  it('hides cameras by layer and by status', () => {
    const off: MapFilters = { ...DEFAULT_FILTERS, layers: { ...DEFAULT_FILTERS.layers, cameras: false } }
    expect(isCameraShown(camera('CAM-01'), off)).toBe(false)
    const noOffline: MapFilters = { ...DEFAULT_FILTERS, statuses: { ...DEFAULT_FILTERS.statuses, offline: false } }
    expect(DEMO_CAMERAS.filter((c) => isCameraShown(c, noOffline))).toHaveLength(11)
    expect(DEMO_CAMERAS.filter((c) => isCameraShown(c, DEFAULT_FILTERS))).toHaveLength(12)
  })

  it('repairs missing, partial or corrupt stored filters', () => {
    expect(normaliseFilters(null)).toEqual(DEFAULT_FILTERS)
    expect(normaliseFilters('nope')).toEqual(DEFAULT_FILTERS)
    const partial = normaliseFilters({ layers: { coverage: false, zones: 'yes' } })
    expect(partial.layers.coverage).toBe(false)
    expect(partial.layers.zones).toBe(true)
    expect(partial.statuses).toEqual(DEFAULT_FILTERS.statuses)
  })

  it('knows when filters are at their defaults', () => {
    expect(filtersAreDefault(DEFAULT_FILTERS)).toBe(true)
    expect(filtersAreDefault(normaliseFilters({ statuses: { alert: false } }))).toBe(false)
  })
})

describe('selection in the URL', () => {
  it('round-trips camera, area and portal selections', () => {
    for (const s of [{ kind: 'camera', id: 'CAM-06' }, { kind: 'area', id: 'main-gate' }, { kind: 'portal', id: 'main-exit' }] as const) {
      expect(parseSelection(serialiseSelection(s))).toEqual(s)
    }
  })

  it('rejects malformed values', () => {
    for (const bad of [null, '', 'CAM-06', 'camera:', 'door:1', ':x']) expect(parseSelection(bad)).toBeNull()
  })

  it('compares selections', () => {
    expect(isSameSelection({ kind: 'camera', id: 'a' }, { kind: 'camera', id: 'a' })).toBe(true)
    expect(isSameSelection({ kind: 'camera', id: 'a' }, { kind: 'area', id: 'a' })).toBe(false)
    expect(isSameSelection(null, null)).toBe(false)
  })
})
