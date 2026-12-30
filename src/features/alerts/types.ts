import type { AlertStatus } from '@/features/dashboard/lib/alert-status'
import type { CameraZone, Severity } from '@/features/dashboard/types'

export type AlertView = AlertStatus | 'all'
export type AlertSort = 'newest' | 'oldest' | 'severity'

export interface AlertFilters {
  query: string
  /** Local `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm`; empty = unbounded */
  from: string
  to: string
  /** `all` or a camera ID */
  camera: string
  zone: CameraZone | 'all'
  severity: Severity | 'all'
  /** Doubles as the All / Active / Acknowledged / Resolved view */
  status: AlertView
  sort: AlertSort
}

/** Internal note on an alert (this browser session only, like alert state itself). */
export interface AlertNote {
  id: string
  text: string
  author: string
  createdAt: number
}

export interface AlertCounts {
  all: number
  active: number
  acknowledged: number
  resolved: number
}
