import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

import { useDashboard } from '@/features/dashboard/store'
import { useInvestigations } from '@/features/investigations/lib/use-investigations'

import { buildEntries, collectHistoryEvents, linkInvestigations, patchParams, readParams, type ParamsPatch } from './history'

/**
 * Every history entry, derived from the shared stores (dashboard events and
 * investigations). Nothing is copied: acknowledgement and investigation state
 * stay in their own stores and flow through here.
 */
export function useHistoryEntries() {
  const live = useDashboard((s) => s.events)
  const investigations = useInvestigations()

  return useMemo(() => {
    const links = linkInvestigations(investigations)
    return { entries: buildEntries(collectHistoryEvents(live), links), links, investigations }
  }, [live, investigations])
}

/** Filters, view, page and the open event, all kept in the URL so Back and shared links restore them. */
export function useHistoryParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = useMemo(() => readParams(searchParams), [searchParams])

  const update = useCallback(
    (patch: ParamsPatch, options?: { replace?: boolean }) => {
      setSearchParams((prev) => patchParams(prev, patch), { replace: options?.replace ?? true })
    },
    [setSearchParams],
  )

  return { ...params, update }
}
