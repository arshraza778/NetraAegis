import type { HealthLevel } from '@/features/cameras/types'
import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { Camera, CameraZone } from '@/features/dashboard/types'
import { areaOfCamera, camerasInArea, neighboursOf, summariseCoverage } from '@/features/environment-map/lib/coverage'
import type { MapArea, MapConnection, MapPortal } from '@/features/environment-map/types'
import type { HistoryEntry } from '@/features/event-history/types'

import type { EnvironmentItem } from '../types'

export interface EnvironmentContext {
  cameras: Camera[]
  areas: MapArea[]
  portals: MapPortal[]
  connections: MapConnection[]
  /** Existing events inside the selected dates */
  scoped: HistoryEntry[]
  getHealth: (cameraId: string) => { level: HealthLevel }
}

const LAYOUT = 'Simulated environment layout'
const REGISTRY = 'Camera records (simulated)'
const ROUTE_KIND = { vehicle: 'Vehicle route', pedestrian: 'Pedestrian route', patrol: 'Patrol route' } as const
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/**
 * Environmental Memory: what the simulated environment records declare about zones,
 * cameras, entrances, routes and how they relate. Static facts are *declared*; the
 * camera-to-camera relationships are *derived* from declared routes. Observation
 * counts and "last observed" come from existing events at the related cameras.
 * Access restrictions are deliberately NOT here: they belong to Security Policy Memory.
 */
export function buildEnvironment(ctx: EnvironmentContext): EnvironmentItem[] {
  const { cameras, areas, portals, connections, scoped } = ctx
  const byCamera = new Map<string, HistoryEntry[]>()
  for (const entry of scoped) {
    if (!entry.camera) continue
    const list = byCamera.get(entry.camera.id) ?? []
    list.push(entry)
    byCamera.set(entry.camera.id, list)
  }
  const observe = (cameraIds: string[]) => {
    const events = cameraIds.flatMap((id) => byCamera.get(id) ?? [])
    return { observations: events.length, lastObserved: events.length ? Math.max(...events.map((e) => e.event.timestamp)) : undefined }
  }
  const camById = new Map(cameras.map((c) => [c.id, c]))
  const areaCameras = (areaId: string) => {
    const area = areas.find((a) => a.id === areaId)
    return area ? camerasInArea(area, cameras) : []
  }
  const items: EnvironmentItem[] = []

  // Zones (map areas)
  for (const area of areas) {
    const cams = camerasInArea(area, cameras)
    const near = neighboursOf(area.id, connections, areas)
    const coverage = summariseCoverage(area, cameras)
    items.push({
      id: `zone:${area.id}`,
      kind: 'zone',
      title: area.label,
      summary: `${ZONE_LABELS[area.category]} zone with ${plural(cams.length, 'camera')} and ${plural(near.length, 'route')}.`,
      basis: 'declared',
      source: LAYOUT,
      zones: [area.category],
      cameraIds: cams.map((c) => c.id),
      facts: [
        { label: 'Zone type', value: ZONE_LABELS[area.category] },
        { label: 'Cameras', value: cams.length ? cams.map((c) => c.id).join(', ') : 'none' },
        { label: 'Connected to', value: near.length ? near.map((n) => n.area.label).join(', ') : 'nothing' },
        { label: 'Camera coverage now', value: coverage.state === 'live' ? `${coverage.connected} of ${coverage.total} streaming` : coverage.state === 'gap' ? 'gap: all cameras offline' : 'no camera' },
      ],
      ...observe(cams.map((c) => c.id)),
      observationNote: cams.length ? undefined : 'No camera covers this zone, so nothing can be observed there.',
      link: { to: '/map', label: 'Environment Map' },
    })
  }

  // Cameras
  for (const camera of cameras) {
    const area = areaOfCamera(camera, areas)
    const portal = portals.filter((p) => p.cameraId === camera.id)
    const health = ctx.getHealth(camera.id).level
    items.push({
      id: `camera:${camera.id}`,
      kind: 'camera',
      title: `${camera.id} · ${camera.name}`,
      summary: `${camera.location}${area ? `, in ${area.label}` : ''}.`,
      basis: 'declared',
      source: REGISTRY,
      zones: [camera.zone],
      cameraIds: [camera.id],
      facts: [
        { label: 'Zone', value: ZONE_LABELS[camera.zone] },
        { label: 'Area', value: area?.label ?? 'not placed on the layout' },
        { label: 'Facing', value: `${Math.round(camera.map.heading)}°` },
        { label: 'Covers', value: portal.length ? portal.map((p) => p.label).join(', ') : 'no entrance or exit' },
        { label: 'Health now', value: health },
        ...(camera.status === 'offline' && camera.lastSeen ? [{ label: 'Status', value: 'offline (see Last observed for its last record)' }] : []),
      ],
      ...observe([camera.id]),
      link: { to: `/cameras/${camera.id}`, label: camera.id },
    })
  }

  // Entrances and exits
  for (const portal of portals) {
    const camera = camById.get(portal.cameraId)
    const area = camera ? areaOfCamera(camera, areas) : undefined
    items.push({
      id: `entrance:${portal.id}`,
      kind: 'entrance',
      title: portal.label,
      summary: `${portal.kind === 'entrance' ? 'Entrance' : 'Exit'} covered by ${portal.cameraId}${area ? ` in ${area.label}` : ''}.`,
      basis: 'declared',
      source: LAYOUT,
      zones: camera ? [camera.zone] : [],
      cameraIds: [portal.cameraId],
      facts: [
        { label: 'Kind', value: portal.kind },
        { label: 'Covered by', value: camera ? `${camera.id} · ${camera.name}` : portal.cameraId },
        { label: 'Area', value: area?.label ?? 'unknown' },
      ],
      ...observe([portal.cameraId]),
      link: { to: '/map', label: 'Environment Map' },
    })
  }

  // Routes
  for (const route of connections) {
    const from = areas.find((a) => a.id === route.from)
    const to = areas.find((a) => a.id === route.to)
    const cams = [...areaCameras(route.from), ...areaCameras(route.to)]
    items.push({
      id: `route:${route.id}`,
      kind: 'route',
      title: route.label,
      summary: `${ROUTE_KIND[route.kind]} from ${from?.label ?? route.from} to ${to?.label ?? route.to}.`,
      basis: 'declared',
      source: LAYOUT,
      zones: [...new Set([from?.category, to?.category].filter((z): z is CameraZone => Boolean(z)))],
      cameraIds: cams.map((c) => c.id),
      facts: [
        { label: 'Type', value: ROUTE_KIND[route.kind] },
        { label: 'From', value: from?.label ?? route.from },
        { label: 'To', value: to?.label ?? route.to },
        { label: 'Cameras at either end', value: cams.length ? cams.map((c) => c.id).join(', ') : 'none' },
      ],
      observations: 0,
      lastObserved: undefined,
      observationNote: 'Routes are declared in the layout. Nothing tracks movement along them, so they have no observations.',
      link: { to: '/map', label: 'Environment Map' },
    })
  }

  // Relationships: cameras whose zones a declared route joins
  const seen = new Set<string>()
  for (const route of connections) {
    for (const a of areaCameras(route.from)) {
      for (const b of areaCameras(route.to)) {
        const [x, y] = a.id < b.id ? [a, b] : [b, a]
        const key = `${x.id}:${y.id}`
        if (seen.has(key)) continue
        seen.add(key)
        items.push({
          id: `relationship:${key}`,
          kind: 'relationship',
          title: `${x.id} ↔ ${y.id}`,
          summary: `${x.name} and ${y.name} cover zones joined by “${route.label}”.`,
          basis: 'derived',
          source: `Derived from ${LAYOUT.toLowerCase()} routes`,
          zones: [...new Set([x.zone, y.zone])],
          cameraIds: [x.id, y.id],
          facts: [
            { label: 'Joined by', value: `${route.label} (${ROUTE_KIND[route.kind].toLowerCase()})` },
            { label: 'Zones', value: `${areaOfCamera(x, areas)?.label ?? '?'} and ${areaOfCamera(y, areas)?.label ?? '?'}` },
            { label: 'Meaning', value: 'Activity may move between these cameras along that route.' },
          ],
          observations: 0,
          lastObserved: undefined,
          observationNote: 'Derived from the layout. No record shows activity actually moving between these two cameras.',
          link: { to: '/map', label: 'Environment Map' },
        })
      }
    }
  }
  return items
}
