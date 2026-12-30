import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

import { SEVERITY_META, SEVERITY_ORDER, STATUS_ORDER } from './presentation'
import type { Investigation, InvestigationSeverity, InvestigationStatus } from '../types'

export type SortKey = 'recent' | 'severity' | 'status'

export interface Filters {
  query: string
  severity: InvestigationSeverity | 'all'
  status: InvestigationStatus | 'all'
  sort: SortKey
}

export const matchesQuery = (inv: Investigation, query: string) => {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const haystack = [inv.id, inv.title, inv.location, ...inv.cameras.flatMap((c) => [c.id, c.name])].join(' ').toLowerCase()
  return q.split(/\s+/).every((term) => haystack.includes(term))
}

export function applyFilters(all: Investigation[], f: Filters): Investigation[] {
  const list = all.filter(
    (inv) => matchesQuery(inv, f.query) && (f.severity === 'all' || inv.severity === f.severity) && (f.status === 'all' || inv.status === f.status),
  )
  const statusRank = (s: InvestigationStatus) => STATUS_ORDER.indexOf(s)
  return list.sort((a, b) => {
    if (f.sort === 'severity') return SEVERITY_META[a.severity].rank - SEVERITY_META[b.severity].rank || b.lastObserved - a.lastObserved
    if (f.sort === 'status') return statusRank(a.status) - statusRank(b.status) || b.lastObserved - a.lastObserved
    return b.lastObserved - a.lastObserved
  })
}

/** Filters live in the URL (?q=&severity=&status=&sort=) so they survive opening a case and going back. */
export function useInvestigationFilters() {
  const [params, setParams] = useSearchParams()

  const filters: Filters = useMemo(() => {
    const severity = params.get('severity') as InvestigationSeverity | null
    const status = params.get('status') as InvestigationStatus | null
    const sort = params.get('sort') as SortKey | null
    return {
      query: params.get('q') ?? '',
      severity: severity && SEVERITY_ORDER.includes(severity) ? severity : 'all',
      status: status && STATUS_ORDER.includes(status) ? status : 'all',
      sort: sort === 'severity' || sort === 'status' ? sort : 'recent',
    }
  }, [params])

  const update = useCallback(
    (patch: Partial<Filters>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          const set = (key: string, value: string | undefined, fallback: string) => {
            if (value === undefined) return
            if (value === fallback) next.delete(key)
            else next.set(key, value)
          }
          set('q', patch.query, '')
          set('severity', patch.severity, 'all')
          set('status', patch.status, 'all')
          set('sort', patch.sort, 'recent')
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  return { filters, update }
}
