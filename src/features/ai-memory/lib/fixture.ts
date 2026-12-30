import { dashboardStore } from '@/features/dashboard/store'
import { buildEntries, collectHistoryEvents, linkInvestigations } from '@/features/event-history/lib/history'
import { SIMULATED_INVESTIGATIONS } from '@/features/investigations/data/simulated-investigations'
import { buildInvestigation } from '@/features/investigations/lib/resolve'
import { investigationStore } from '@/features/investigations/store'

import { buildMemory, type MemoryInput } from './memory'

/** The same shared records the page reads, assembled outside React (used by tests). */
export function memoryFromStores(overrides: Partial<MemoryInput> = {}) {
  const events = dashboardStore.getState().events
  const { records, generated } = investigationStore.getState()
  const investigations = [...SIMULATED_INVESTIGATIONS, ...generated].flatMap((seed) => (records[seed.id] ? [buildInvestigation(seed, records[seed.id], events)] : []))
  const entries = buildEntries(collectHistoryEvents(events), linkInvestigations(investigations))
  return { entries, investigations, memory: buildMemory({ entries, ...overrides }) }
}
