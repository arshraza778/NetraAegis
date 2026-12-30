import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { CameraZone, Severity } from '@/features/dashboard/types'

import type { ReportFilters, ReportParams, ReportView } from '../types'
import { parseDay } from './period'
import { DEFAULT_REPORT_FILTERS } from './report'

const ZONES = Object.keys(ZONE_LABELS) as CameraZone[]
const SEVERITIES = Object.keys(SEVERITY_META) as Severity[]
const pick = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback
const day = (value: string | null) => (value && parseDay(value) ? value : '')

export function readReportParams(params: URLSearchParams): ReportParams {
  const camera = params.get('camera')
  return {
    view: pick<ReportView>(params.get('view'), ['weekly', 'monthly'], 'daily'),
    date: day(params.get('date')),
    from: day(params.get('from')),
    to: day(params.get('to')),
    filters: {
      camera: camera !== null && DEMO_CAMERAS.some((c) => c.id === camera) ? camera : 'all',
      zone: pick(params.get('zone'), ZONES, 'all' as const),
      severity: pick(params.get('severity'), SEVERITIES, 'all' as const),
    },
    incidentId: params.get('incident') || null,
  }
}

export type ReportParamsPatch = Partial<ReportFilters> & {
  view?: ReportView
  date?: string
  from?: string
  to?: string
  incidentId?: string | null
}

/**
 * New URL params with `patch` applied; defaults are omitted. Picking a view or a
 * date returns to a standard period, so it clears any custom From–To range.
 */
export function patchReportParams(prev: URLSearchParams, patch: ReportParamsPatch): URLSearchParams {
  const next = new URLSearchParams(prev)
  const set = (key: string, value: string | undefined, fallback = '') => {
    if (value === undefined) return
    if (value === fallback) next.delete(key)
    else next.set(key, value)
  }
  if (patch.view !== undefined || patch.date !== undefined) {
    if (patch.from === undefined) next.delete('from')
    if (patch.to === undefined) next.delete('to')
  }
  set('view', patch.view, 'daily')
  set('date', patch.date)
  set('from', patch.from)
  set('to', patch.to)
  for (const key of ['camera', 'zone', 'severity'] as const) set(key, patch[key], DEFAULT_REPORT_FILTERS[key])
  if (patch.incidentId !== undefined) {
    if (patch.incidentId) next.set('incident', patch.incidentId)
    else next.delete('incident')
  }
  return next
}

export const hasActiveReportFilters = (f: ReportFilters) => (Object.keys(DEFAULT_REPORT_FILTERS) as (keyof ReportFilters)[]).some((k) => f[k] !== DEFAULT_REPORT_FILTERS[k])
