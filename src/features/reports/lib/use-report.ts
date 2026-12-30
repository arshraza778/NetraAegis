import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { getCameraHealth } from '@/features/cameras/data/camera-health'
import { DEMO_CAMERAS, DEMO_SOCIETY } from '@/features/dashboard/data/demo-data'
import { useHistoryEntries } from '@/features/event-history/lib/use-history'

import { patchReportParams, readReportParams, type ReportParamsPatch } from './params'
import { resolvePeriod } from './period'
import { buildReport } from './report'

/** View, dates, filters and the open incident, all kept in the URL. */
export function useReportParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = useMemo(() => readReportParams(searchParams), [searchParams])
  const update = useCallback(
    (patch: ReportParamsPatch, options?: { replace?: boolean }) =>
      setSearchParams((prev) => patchReportParams(prev, patch), { replace: options?.replace ?? true }),
    [setSearchParams],
  )
  return { ...params, update }
}

/**
 * The report for the current URL state, derived from the shared stores (events,
 * alerts, investigations, camera health). Nothing is stored or copied here, so it
 * always agrees with the other pages.
 */
export function useReport(params: ReturnType<typeof readReportParams>, generatedAt: number) {
  const { entries, links, investigations } = useHistoryEntries()
  // "Today" for the default period is fixed when the page opens.
  const [openedAt] = useState(() => Date.now())

  const period = useMemo(
    () => resolvePeriod({ view: params.view, date: params.date, from: params.from, to: params.to }, openedAt),
    [params.view, params.date, params.from, params.to, openedAt],
  )
  const report = useMemo(
    () => buildReport({ society: DEMO_SOCIETY.name, entries, investigations, links, cameras: DEMO_CAMERAS, getHealth: getCameraHealth, period, filters: params.filters, generatedAt }),
    [entries, investigations, links, period, params.filters, generatedAt],
  )
  return { report, investigations, openedAt }
}
