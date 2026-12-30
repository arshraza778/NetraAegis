import { useMemo } from 'react'

import { useNow } from '@/hooks/use-now'

import { usePersonSearch } from '../store'
import { runSearch } from './search-engine'

export type ResultSort = 'confidence' | 'newest' | 'oldest'

/** Results for the submitted query, re-filtered live as filters change. */
export function useSearchResults(sort: ResultSort = 'confidence') {
  const submitted = usePersonSearch((s) => s.submitted)
  const filters = usePersonSearch((s) => s.filters)
  const now = useNow(60_000)

  return useMemo(() => {
    if (!submitted) return []
    const results = runSearch(submitted, filters, now)
    if (sort === 'newest') return [...results].sort((a, b) => b.primary.timestamp - a.primary.timestamp)
    if (sort === 'oldest') return [...results].sort((a, b) => a.primary.timestamp - b.primary.timestamp)
    return results
  }, [submitted, filters, now, sort])
}
