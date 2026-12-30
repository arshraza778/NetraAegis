import { BellRing, Check, CheckCheck, type LucideIcon } from 'lucide-react'

import type { ActivityEvent } from '../types'

/**
 * Alert lifecycle, derived from the shared event record (no separate alert list):
 * Active = not yet acknowledged, Acknowledged = being handled, Resolved = closed.
 */
export type AlertStatus = 'active' | 'acknowledged' | 'resolved'

export const ALERT_STATUSES: AlertStatus[] = ['active', 'acknowledged', 'resolved']

export function getAlertStatus(event: Pick<ActivityEvent, 'acknowledged' | 'resolved'>): AlertStatus {
  if (event.resolved) return 'resolved'
  return event.acknowledged ? 'acknowledged' : 'active'
}

export const ALERT_STATUS_META: Record<AlertStatus, { label: string; variant: 'warning' | 'subtle' | 'success'; icon: LucideIcon; hint: string }> = {
  active: { label: 'Active', variant: 'warning', icon: BellRing, hint: 'Awaiting review. Nobody has acknowledged it yet.' },
  acknowledged: { label: 'Acknowledged', variant: 'subtle', icon: Check, hint: 'Seen by an operator and being handled.' },
  resolved: { label: 'Resolved', variant: 'success', icon: CheckCheck, hint: 'Closed. It can be reopened.' },
}
