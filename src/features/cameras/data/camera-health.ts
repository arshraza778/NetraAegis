/**
 * ============================================================================
 *  SIMULATED DEMO DATA — camera device health
 * ============================================================================
 *  Fictional health telemetry for the 12 demo cameras defined in
 *  `features/dashboard/data/demo-data.ts`. Entries are keyed by the existing
 *  camera IDs; this file adds health details only and never redefines a camera.
 *  Offline cameras carry no live telemetry, consistent with their status there.
 * ============================================================================
 */
import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'

import type { CameraHealth } from '../types'

type HealthRecord = Omit<CameraHealth, 'cameraId'>

const DOME_HD = 'VI-Dome HD (demo model)'
const BULLET_4K = 'VI-Bullet 4K (demo model)'

const HEALTH_BY_CAMERA: Record<string, HealthRecord> = {
  'CAM-01': {
    level: 'healthy', score: 98, uptime30d: 99.9, latencyMs: 38, bitrateMbps: 8.2, packetLossPercent: 0.1,
    temperatureC: 41, recording: 'recording', firmware: 'v5.2.1', model: BULLET_4K, ipAddress: '10.20.1.11',
    installedOn: '2025-03-14', lastMaintenance: '2026-11-02', issues: [],
  },
  'CAM-02': {
    level: 'healthy', score: 97, uptime30d: 99.8, latencyMs: 41, bitrateMbps: 7.9, packetLossPercent: 0.2,
    temperatureC: 42, recording: 'recording', firmware: 'v5.2.1', model: BULLET_4K, ipAddress: '10.20.1.12',
    installedOn: '2025-03-14', lastMaintenance: '2026-11-02', issues: [],
  },
  'CAM-03': {
    level: 'healthy', score: 95, uptime30d: 99.5, latencyMs: 52, bitrateMbps: 3.1, packetLossPercent: 0.3,
    temperatureC: 36, recording: 'recording', firmware: 'v4.8.0', model: DOME_HD, ipAddress: '10.20.2.13',
    installedOn: '2025-04-02', lastMaintenance: '2026-10-18', issues: [],
  },
  'CAM-04': {
    level: 'healthy', score: 94, uptime30d: 99.4, latencyMs: 55, bitrateMbps: 3.0, packetLossPercent: 0.4,
    temperatureC: 37, recording: 'recording', firmware: 'v4.8.0', model: DOME_HD, ipAddress: '10.20.2.14',
    installedOn: '2025-04-02', lastMaintenance: '2026-10-18', issues: [],
  },
  'CAM-05': {
    level: 'degraded', score: 78, uptime30d: 97.2, latencyMs: 118, bitrateMbps: 1.8, packetLossPercent: 2.6,
    temperatureC: 44, recording: 'recording', firmware: 'v4.7.3', model: DOME_HD, ipAddress: '10.20.3.15',
    installedOn: '2025-05-20', lastMaintenance: '2026-08-09',
    issues: ['Elevated packet loss on the basement network uplink', 'Low light — infrared compensation active'],
  },
  'CAM-06': {
    level: 'healthy', score: 92, uptime30d: 99.1, latencyMs: 47, bitrateMbps: 8.0, packetLossPercent: 0.5,
    temperatureC: 46, recording: 'recording', firmware: 'v5.2.1', model: BULLET_4K, ipAddress: '10.20.3.16',
    installedOn: '2025-05-20', lastMaintenance: '2026-11-02', issues: [],
  },
  'CAM-07': {
    level: 'healthy', score: 96, uptime30d: 99.7, latencyMs: 44, bitrateMbps: 3.2, packetLossPercent: 0.2,
    temperatureC: 35, recording: 'recording', firmware: 'v4.8.0', model: DOME_HD, ipAddress: '10.20.4.17',
    installedOn: '2025-06-11', lastMaintenance: '2026-10-18', issues: [],
  },
  'CAM-08': {
    level: 'healthy', score: 90, uptime30d: 98.9, latencyMs: 58, bitrateMbps: 3.0, packetLossPercent: 0.6,
    temperatureC: 39, recording: 'recording', firmware: 'v4.8.0', model: DOME_HD, ipAddress: '10.20.4.18',
    installedOn: '2025-06-11', lastMaintenance: '2026-09-27', issues: [],
  },
  'CAM-09': {
    level: 'degraded', score: 74, uptime30d: 96.8, latencyMs: 96, bitrateMbps: 1.6, packetLossPercent: 1.9,
    temperatureC: 43, recording: 'recording', firmware: 'v4.6.2', model: DOME_HD, ipAddress: '10.20.4.19',
    installedOn: '2025-06-11', lastMaintenance: '2026-07-15',
    issues: ['Frame rate below target (15 of 20 fps)', 'Firmware two releases behind'],
  },
  'CAM-10': {
    level: 'healthy', score: 96, uptime30d: 99.6, latencyMs: 50, bitrateMbps: 3.1, packetLossPercent: 0.3,
    temperatureC: 36, recording: 'recording', firmware: 'v4.8.0', model: DOME_HD, ipAddress: '10.20.2.20',
    installedOn: '2025-04-02', lastMaintenance: '2026-10-18', issues: [],
  },
  'CAM-11': {
    level: 'critical', score: 12, uptime30d: 94.6, latencyMs: null, bitrateMbps: null, packetLossPercent: null,
    temperatureC: null, recording: 'interrupted', firmware: 'v4.8.0', model: DOME_HD, ipAddress: '10.20.5.21',
    installedOn: '2025-07-01', lastMaintenance: '2026-09-27',
    issues: ['No video signal', 'Device not responding to heartbeat checks', 'Recording interrupted'],
  },
  'CAM-12': {
    level: 'healthy', score: 91, uptime30d: 99.0, latencyMs: 61, bitrateMbps: 7.6, packetLossPercent: 0.7,
    temperatureC: 39, recording: 'recording', firmware: 'v5.2.1', model: BULLET_4K, ipAddress: '10.20.5.22',
    installedOn: '2025-07-01', lastMaintenance: '2026-11-02', issues: [],
  },
}

if (import.meta.env.DEV) {
  const missing = DEMO_CAMERAS.filter((c) => !HEALTH_BY_CAMERA[c.id]).map((c) => c.id)
  const orphaned = Object.keys(HEALTH_BY_CAMERA).filter((id) => !DEMO_CAMERAS.some((c) => c.id === id))
  if (missing.length || orphaned.length) {
    console.warn('[camera-health] demo health data out of sync with cameras', { missing, orphaned })
  }
}

/** Health for a camera; cameras without a record are reported as critical/unknown. */
export function getCameraHealth(cameraId: string): CameraHealth {
  const record = HEALTH_BY_CAMERA[cameraId]
  if (record) return { cameraId, ...record }
  return {
    cameraId, level: 'critical', score: 0, uptime30d: 0, latencyMs: null, bitrateMbps: null,
    packetLossPercent: null, temperatureC: null, recording: 'interrupted', firmware: '—', model: '—',
    ipAddress: '—', installedOn: '—', lastMaintenance: '—', issues: ['No health data available'],
  }
}
