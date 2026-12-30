import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

import { useHistoryEntries } from '@/features/event-history/lib/use-history'

import { patchAlertParams, readAlertParams, selectAlerts, type AlertParamsPatch } from './alerts'

/** Alerts as history entries (shared events + their camera, zone, source and investigation links). */
export function useAlertEntries() {
  const { entries, links, investigations } = useHistoryEntries()
  const alerts = useMemo(() => selectAlerts(entries), [entries])
  return { alerts, entries, links, investigations }
}

/** Filters, view and the open alert, kept in the URL so Back and shared links restore them. */
export function useAlertParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = useMemo(() => readAlertParams(searchParams), [searchParams])
  const update = useCallback(
    (patch: AlertParamsPatch, options?: { replace?: boolean }) =>
      setSearchParams((prev) => patchAlertParams(prev, patch), { replace: options?.replace ?? true }),
    [setSearchParams],
  )
  return { ...params, update }
}
