import { useMemo } from 'react'

import { useDashboard } from '@/features/dashboard/store'

import { SIMULATED_INVESTIGATIONS } from '../data/simulated-investigations'
import { useInvestigationStore } from '../store'
import type { Investigation } from '../types'
import { buildInvestigation } from './resolve'

/** All investigations, re-derived whenever management state or shared alerts change. */
export function useInvestigations(): Investigation[] {
  const records = useInvestigationStore((s) => s.records)
  const generated = useInvestigationStore((s) => s.generated)
  const events = useDashboard((s) => s.events)

  return useMemo(
    () =>
      [...SIMULATED_INVESTIGATIONS, ...generated].flatMap((seed) =>
        records[seed.id] ? [buildInvestigation(seed, records[seed.id], events)] : [],
      ),
    [records, generated, events],
  )
}

export function useInvestigation(id: string | undefined) {
  const all = useInvestigations()
  return useMemo(() => all.find((i) => i.id === id), [all, id])
}
