import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { CameraZone } from '@/features/dashboard/types'

import type { MemoryFilters, MemoryParams, MemoryTab, ReviewStatus } from '../types'
import { dayBoundary } from './time'

export const DEFAULT_FILTERS: MemoryFilters = { query: '', camera: 'all', zone: 'all', type: 'all', from: '', to: '', status: 'all' }
export const TABS: MemoryTab[] = ['environment', 'patterns', 'timeline', 'policy']

const ZONES = Object.keys(ZONE_LABELS) as CameraZone[]
const STATUSES: ReviewStatus[] = ['proposed', 'approved', 'rejected', 'corrected']
const pick = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback
const day = (v: string | null) => (v && dayBoundary(v, 'start') !== undefined ? v : '')

export function readMemoryParams(params: URLSearchParams): MemoryParams {
  const camera = params.get('camera')
  return {
    tab: pick<MemoryTab>(params.get('tab'), TABS, 'environment'),
    filters: {
      query: params.get('q') ?? '',
      camera: camera !== null && DEMO_CAMERAS.some((c) => c.id === camera) ? camera : 'all',
      zone: pick(params.get('zone'), ZONES, 'all' as const),
      type: params.get('type') ?? 'all',
      from: day(params.get('from')),
      to: day(params.get('to')),
      status: pick(params.get('status'), STATUSES, 'all' as const),
    },
    patternId: params.get('pattern') || null,
  }
}

const NAMES: Record<keyof MemoryFilters, string> = { query: 'q', camera: 'camera', zone: 'zone', type: 'type', from: 'from', to: 'to', status: 'status' }

export type MemoryParamsPatch = Partial<MemoryFilters> & { tab?: MemoryTab; patternId?: string | null }

/** New URL params with `patch` applied. Defaults are omitted; changing tab clears the memory type, which differs per tab. */
export function patchMemoryParams(prev: URLSearchParams, patch: MemoryParamsPatch): URLSearchParams {
  const next = new URLSearchParams(prev)
  if (patch.tab !== undefined) {
    if (patch.tab === 'environment') next.delete('tab')
    else next.set('tab', patch.tab)
    if (patch.type === undefined) next.delete('type')
    next.delete('pattern')
    next.delete('status')
  }
  for (const key of Object.keys(NAMES) as (keyof MemoryFilters)[]) {
    const value = patch[key]
    if (value === undefined) continue
    if (value === DEFAULT_FILTERS[key]) next.delete(NAMES[key])
    else next.set(NAMES[key], value)
  }
  if (patch.patternId !== undefined) {
    if (patch.patternId) next.set('pattern', patch.patternId)
    else next.delete('pattern')
  }
  return next
}

export const hasActiveFilters = (f: MemoryFilters) =>
  (['query', 'camera', 'zone', 'type', 'from', 'to', 'status'] as const).some((k) => f[k] !== DEFAULT_FILTERS[k])
