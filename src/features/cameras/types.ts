import type { CameraZone } from '@/features/dashboard/types'

export type HealthLevel = 'healthy' | 'degraded' | 'critical'

/**
 * Device health for a camera. Linked to the shared camera record by `cameraId`;
 * status, resolution and frame rate are read from that record, never duplicated here.
 */
export interface CameraHealth {
  cameraId: string
  level: HealthLevel
  /** 0–100 composite health score */
  score: number
  uptime30d: number
  latencyMs: number | null
  bitrateMbps: number | null
  packetLossPercent: number | null
  temperatureC: number | null
  recording: 'recording' | 'interrupted'
  firmware: string
  model: string
  ipAddress: string
  installedOn: string
  lastMaintenance: string
  issues: string[]
}

export type ConnectionFilter = 'all' | 'online' | 'offline'

export type DirectoryView = 'grid' | 'list'

export interface CameraFilters {
  query: string
  zone: CameraZone | 'all'
  connection: ConnectionFilter
}
