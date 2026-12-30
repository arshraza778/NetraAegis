/**
 * ============================================================================
 *  SIMULATED ENVIRONMENT LAYOUT
 * ============================================================================
 *  A schematic, illustrative layout of the demo society. It is NOT a real
 *  architectural drawing or survey, and none of these numbers are geographic
 *  coordinates — they are arbitrary units in a 400×280 drawing space, the same
 *  space the Overview's society map uses for `camera.map`.
 *
 *  Camera records are NOT defined here. Positions and headings come from
 *  `features/dashboard/data/demo-data.ts`; this file only describes the
 *  surroundings (areas, entrances/exits, routes) and references cameras by ID.
 * ============================================================================
 */
import type { MapArea, MapConnection, MapPortal, MapStructure } from '../types'

export const CANVAS = { width: 400, height: 280 } as const

export const LAYOUT_DISCLAIMER = 'Simulated environment layout — not a real architectural map'

export const STRUCTURES: MapStructure[] = [
  { id: 'tower-a', label: 'Tower A', kind: 'building', x: 55, y: 55, w: 58, h: 44 },
  { id: 'tower-b', label: 'Tower B', kind: 'building', x: 55, y: 120, w: 58, h: 44 },
  { id: 'tower-c', label: 'Tower C', kind: 'building', x: 287, y: 55, w: 58, h: 44 },
  { id: 'tower-d', label: 'Tower D', kind: 'building', x: 287, y: 120, w: 58, h: 44 },
  { id: 'clubhouse', label: 'Clubhouse', kind: 'building', x: 163, y: 64, w: 74, h: 38 },
  { id: 'pool', label: 'Pool', kind: 'water', x: 172, y: 112, w: 56, h: 28 },
  { id: 'park', label: 'Park', kind: 'green', x: 52, y: 180, w: 86, h: 40 },
  { id: 'visitor-lot', label: 'Visitor parking', kind: 'parking', x: 262, y: 180, w: 86, h: 40 },
  { id: 'basement-ramp', label: 'B1', kind: 'ramp', x: 184, y: 160, w: 32, h: 18 },
]

/**
 * Named regions. Rectangles do not overlap, and every camera sits inside exactly
 * one of them (enforced by tests). `category` reuses the shared camera zone taxonomy.
 */
export const AREAS: MapArea[] = [
  { id: 'north-perimeter', label: 'North perimeter strip', shortLabel: 'North perimeter', category: 'perimeter', restricted: true,
    rect: { x: 24, y: 12, w: 230, h: 24 }, note: 'Boundary wall maintenance strip — no resident access.' },
  { id: 'rear-gate', label: 'Rear service gate', shortLabel: 'Rear gate', labelAnchor: 'bottom', category: 'entry', restricted: true,
    rect: { x: 306, y: 10, w: 50, h: 36 }, note: 'Service and staff vehicles only.' },
  { id: 'clubhouse', label: 'Clubhouse', category: 'amenity', rect: { x: 150, y: 38, w: 100, h: 66 } },
  { id: 'tower-a', label: 'Tower A lobby', category: 'lobby', rect: { x: 44, y: 48, w: 92, h: 58 } },
  { id: 'tower-c', label: 'Tower C lobby', category: 'lobby', rect: { x: 264, y: 48, w: 92, h: 58 } },
  { id: 'pool-deck', label: 'Pool deck', category: 'amenity', rect: { x: 150, y: 106, w: 110, h: 40 } },
  { id: 'tower-b', label: 'Tower B lobby', category: 'lobby', rect: { x: 44, y: 112, w: 92, h: 58 } },
  { id: 'basement-p1', label: 'Basement parking P1', shortLabel: 'Basement P1', category: 'parking', restricted: true,
    rect: { x: 176, y: 152, w: 48, h: 40 }, note: 'Resident vehicles only.' },
  { id: 'childrens-park', label: "Children's park", category: 'amenity', rect: { x: 44, y: 176, w: 100, h: 52 } },
  { id: 'visitor-parking', label: 'Visitor parking', category: 'parking', rect: { x: 256, y: 176, w: 100, h: 56 } },
  { id: 'main-gate', label: 'Main gate', category: 'entry', rect: { x: 164, y: 222, w: 72, h: 44 } },
]

/** Entrances and exits. Each is covered by an existing camera, referenced by ID. */
export const PORTALS: MapPortal[] = [
  { id: 'main-entry', label: 'Main gate — entry', kind: 'entrance', x: 189, y: 268, cameraId: 'CAM-01' },
  { id: 'main-exit', label: 'Main gate — exit', kind: 'exit', x: 211, y: 268, cameraId: 'CAM-02' },
  { id: 'rear-entry', label: 'Rear service gate — entry', kind: 'entrance', x: 331, y: 7, cameraId: 'CAM-11' },
]

/** Routes between areas (by area ID). */
export const CONNECTIONS: MapConnection[] = [
  { id: 'c-gate-ramp', from: 'main-gate', to: 'basement-p1', kind: 'vehicle', label: 'Basement ramp' },
  { id: 'c-gate-visitor', from: 'main-gate', to: 'visitor-parking', kind: 'vehicle', label: 'Ring road east',
    via: [{ x: 200, y: 232 }, { x: 306, y: 232 }] },
  { id: 'c-gate-park', from: 'main-gate', to: 'childrens-park', kind: 'pedestrian', label: 'Walkway west',
    via: [{ x: 200, y: 232 }, { x: 94, y: 232 }] },
  { id: 'c-ramp-pool', from: 'basement-p1', to: 'pool-deck', kind: 'pedestrian', label: 'Lift core' },
  { id: 'c-pool-club', from: 'pool-deck', to: 'clubhouse', kind: 'pedestrian', label: 'Central walkway' },
  { id: 'c-club-a', from: 'clubhouse', to: 'tower-a', kind: 'pedestrian', label: 'Walkway to Tower A',
    via: [{ x: 150, y: 73 }] },
  { id: 'c-club-c', from: 'clubhouse', to: 'tower-c', kind: 'pedestrian', label: 'Walkway to Tower C',
    via: [{ x: 250, y: 73 }] },
  { id: 'c-a-b', from: 'tower-a', to: 'tower-b', kind: 'pedestrian', label: 'Tower link' },
  { id: 'c-b-park', from: 'tower-b', to: 'childrens-park', kind: 'pedestrian', label: 'Park path' },
  { id: 'c-c-rear', from: 'tower-c', to: 'rear-gate', kind: 'vehicle', label: 'Service road',
    via: [{ x: 331, y: 77 }] },
  { id: 'c-rear-north', from: 'rear-gate', to: 'north-perimeter', kind: 'patrol', label: 'Perimeter patrol route',
    via: [{ x: 331, y: 24 }, { x: 139, y: 24 }] },
]
