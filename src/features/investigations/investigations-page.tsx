import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { FlaskConical, SearchX } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { DEMO_SOCIETY } from '@/features/dashboard/data/demo-data'

import { InvestigationTable } from './components/investigation-table'
import { InvestigationsToolbar } from './components/investigations-toolbar'
import { applyFilters, useInvestigationFilters } from './lib/filters'
import { useInvestigations } from './lib/use-investigations'

/** Investigations dashboard: every case, with search and filters. */
export function InvestigationsPage() {
  const all = useInvestigations()
  const { filters, update } = useInvestigationFilters()
  const { search } = useLocation()

  // Keep typed text locally so fast typing is never overwritten by the URL update.
  const [query, setQuery] = useState(filters.query)
  const effective = useMemo(() => ({ ...filters, query }), [filters, query])
  const visible = useMemo(() => applyFilters(all, effective), [all, effective])

  const change = (patch: Parameters<typeof update>[0]) => {
    if (patch.query !== undefined) setQuery(patch.query)
    update(patch)
  }
  const anyActive = query !== '' || filters.severity !== 'all' || filters.status !== 'all'

  const stat = (label: string, value: number, tone?: string) => (
    <div className="rounded-lg border border-border bg-card px-3 py-2">
      <p className={`font-mono text-lg font-semibold tabular-nums ${tone ?? ''}`}>{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  )

  return (
    <div className="@container h-full overflow-y-auto">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 p-5 @min-[1100px]:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Investigations</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {DEMO_SOCIETY.name} · {all.length} investigations · {all.filter((i) => i.status !== 'resolved').length} unresolved
            </p>
          </div>
          <p className="flex items-center gap-1.5 rounded-md border border-warning/30 bg-warning/10 px-2.5 py-1 text-xs text-amber-300">
            <FlaskConical className="size-3.5" /> Simulated data: no real footage or AI analysis
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 @min-[700px]:grid-cols-4">
          {stat('Open', all.filter((i) => i.status === 'open').length)}
          {stat('Awaiting acknowledgement', all.filter((i) => !i.acknowledged && i.status !== 'resolved').length, 'text-warning')}
          {stat('Critical or high, unresolved', all.filter((i) => (i.severity === 'critical' || i.severity === 'high') && i.status !== 'resolved').length, 'text-red-300')}
          {stat('Awaiting human review', all.filter((i) => i.review.state === 'pending').length)}
        </div>

        <InvestigationsToolbar filters={effective} all={all} onChange={change} />

        <p className="text-xs text-muted-foreground" aria-live="polite">
          Showing {visible.length} of {all.length}
        </p>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-10 text-center">
            <SearchX className="size-6 text-muted-foreground" />
            <p className="text-sm font-medium">No investigations match these filters</p>
            {anyActive && (
              <Button variant="outline" size="sm" onClick={() => change({ query: '', severity: 'all', status: 'all' })}>
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <InvestigationTable investigations={visible} search={search} />
        )}
      </div>
    </div>
  )
}
