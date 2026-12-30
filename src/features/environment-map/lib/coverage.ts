import type { Camera, CameraStatus } from '@/features/dashboard/types'

import type { MapArea, MapConnection, MapFilters, MapPortal } from '../types'
import { pointInRect } from './geometry'

/** The area a camera stands in, matched by its (existing) map position. */
export const areaOfCamera = (camera: Camera, areas: MapArea[]) =>
  areas.find((area) => pointInRect(camera.map, area.rect))

export const camerasInArea = (area: MapArea, cameras: Camera[]) =>
  cameras.filter((camera) => pointInRect(camera.map, area.rect))

export type AreaCoverage = 'live' | 'gap' | 'none'

export interface AreaCoverageSummary {
  state: AreaCoverage
  total: number
  connected: number
}

/**
 * "live": at least one camera in the area is streaming (online or alerting).
 * "gap":  the area has cameras, but all are offline.
 * "none": the area has no camera.
 */
export function summariseCoverage(area: MapArea, cameras: Camera[]): AreaCoverageSummary {
  const inArea = camerasInArea(area, cameras)
  const connected = inArea.filter((c) => c.status !== 'offline').length
  return {
    total: inArea.length,
    connected,
    state: inArea.length === 0 ? 'none' : connected > 0 ? 'live' : 'gap',
  }
}

/** Areas directly connected to `areaId`, with the connecting route. */
export function neighboursOf(areaId: string, connections: MapConnection[], areas: MapArea[]) {
  return connections.flatMap((connection) => {
    const otherId = connection.from === areaId ? connection.to : connection.to === areaId ? connection.from : null
    const area = otherId ? areas.find((a) => a.id === otherId) : undefined
    return area ? [{ area, connection }] : []
  })
}

export const portalsOfCamera = (cameraId: string, portals: MapPortal[]) => portals.filter((p) => p.cameraId === cameraId)

export const isCameraShown = (camera: Camera, filters: MapFilters) => filters.layers.cameras && filters.statuses[camera.status]

export const countByStatus = (cameras: Camera[]): Record<CameraStatus, number> => ({
  online: cameras.filter((c) => c.status === 'online').length,
  alert: cameras.filter((c) => c.status === 'alert').length,
  offline: cameras.filter((c) => c.status === 'offline').length,
})
