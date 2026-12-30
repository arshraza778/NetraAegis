import type { Camera } from '@/features/dashboard/types'

import type { HealthLevel } from '../types'

export const HEALTH_META: Record<
  HealthLevel,
  { label: string; badge: 'success' | 'warning' | 'destructive'; text: string; stroke: string }
> = {
  healthy: { label: 'Healthy', badge: 'success', text: 'text-success', stroke: 'var(--success)' },
  degraded: { label: 'Degraded', badge: 'warning', text: 'text-warning', stroke: 'var(--warning)' },
  critical: { label: 'Critical', badge: 'destructive', text: 'text-destructive', stroke: 'var(--destructive)' },
}

/** "Online" covers alerting cameras too: they are connected and streaming. */
export const isConnected = (camera: Camera) => camera.status !== 'offline'

const COMPASS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east']

/** Map heading (SVG degrees: 0 = east, -90 = north) to a compass word. */
export function facingDirection(heading: number) {
  const normalised = ((heading % 360) + 360) % 360
  return COMPASS[Math.round(normalised / 45) % 8]
}
