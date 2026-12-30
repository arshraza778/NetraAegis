import { getCameraHealth } from '@/features/cameras/data/camera-health'
import { DEMO_CAMERAS, DEMO_SOCIETY } from '@/features/dashboard/data/demo-data'
import { dashboardStore } from '@/features/dashboard/store'
import { buildEntries, collectHistoryEvents, linkInvestigations } from '@/features/event-history/lib/history'
import { SIMULATED_INVESTIGATIONS } from '@/features/investigations/data/simulated-investigations'
import { buildInvestigation } from '@/features/investigations/lib/resolve'
import { investigationStore } from '@/features/investigations/store'

import type { ReportFilters, ReportPeriod } from '../types'
import { DEFAULT_REPORT_FILTERS, buildReport, type ReportInput } from './report'

/** The same shared records the page reads, assembled outside React (used by tests). */
export function reportInputFromStores(period: ReportPeriod, filters: ReportFilters = DEFAULT_REPORT_FILTERS, generatedAt = Date.now()): ReportInput {
  const events = dashboardStore.getState().events
  const { records, generated } = investigationStore.getState()
  const investigations = [...SIMULATED_INVESTIGATIONS, ...generated].flatMap((seed) => (records[seed.id] ? [buildInvestigation(seed, records[seed.id], events)] : []))
  const links = linkInvestigations(investigations)
  return {
    society: DEMO_SOCIETY.name,
    entries: buildEntries(collectHistoryEvents(events), links),
    investigations,
    links,
    cameras: DEMO_CAMERAS,
    getHealth: getCameraHealth,
    period,
    filters,
    generatedAt,
  }
}

export const reportFromStores = (period: ReportPeriod, filters?: ReportFilters) => buildReport(reportInputFromStores(period, filters))
