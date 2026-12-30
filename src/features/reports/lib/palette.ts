import type { Severity } from '@/features/dashboard/types'

/** Chart colours, used on screen, in print and in the PDF so all three match. */
export const CHART = {
  events: '#8b5cf6',
  alerts: '#f59e0b',
  severity: { high: '#ef4444', medium: '#f59e0b', low: '#8b5cf6', info: '#64748b' } as Record<Severity, string>,
  health: { healthy: '#22c55e', degraded: '#f59e0b', critical: '#ef4444' },
}
