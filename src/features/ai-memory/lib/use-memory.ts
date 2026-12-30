import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

import { useHistoryEntries } from '@/features/event-history/lib/use-history'

import { useMemoryReviews } from '../store'
import { buildMemory } from './memory'
import { patchMemoryParams, readMemoryParams, type MemoryParamsPatch } from './params'

/** Tab, filters and the open pattern, kept in the URL. */
export function useMemoryParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = useMemo(() => readMemoryParams(searchParams), [searchParams])
  const update = useCallback(
    (patch: MemoryParamsPatch, options?: { replace?: boolean }) =>
      setSearchParams((prev) => patchMemoryParams(prev, patch), { replace: options?.replace ?? true }),
    [setSearchParams],
  )
  return { ...params, update }
}

/** Memory derived from the shared stores (events, alerts, investigations) and the simulated layout. Nothing is stored here. */
export function useMemory(from: string, to: string) {
  const { entries, investigations } = useHistoryEntries()
  const { reviews, audit } = useMemoryReviews()
  const memory = useMemo(() => buildMemory({ entries, audit, from, to }), [entries, audit, from, to])
  return { memory, entries, investigations, reviews, audit }
}
