import { Search, X } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

import { SEVERITY_META, SEVERITY_ORDER, STATUS_META, STATUS_ORDER } from '../lib/presentation'
import type { Filters, SortKey } from '../lib/filters'
import type { Investigation } from '../types'
import { applyFilters } from '../lib/filters'

interface Props {
  filters: Filters
  all: Investigation[]
  onChange: (patch: Partial<Filters>) => void
}

function Group<T extends string>({ label, value, options, onSelect }: { label: string; value: T | 'all'; options: { value: T | 'all'; label: string; count: number }[]; onSelect: (v: T | 'all') => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={label}>
      <span className="mr-1 text-xs text-muted-foreground">{label}</span>
      {options.map((o) => {
        const selected = value === o.value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onSelect(o.value)}
            className={cn(
              'flex h-7 items-center gap-1.5 rounded-full border border-border px-3 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground',
              selected && 'border-primary/50 bg-primary-subtle text-accent-foreground',
              o.count === 0 && !selected && 'opacity-50',
            )}
          >
            {o.label}
            <span className="font-mono text-[10.5px] opacity-70 tabular-nums">{o.count}</span>
          </button>
        )
      })}
    </div>
  )
}

export function InvestigationsToolbar({ filters, all, onChange }: Props) {
  // Faceted counts: each group counts what it would show given the other filters.
  const severityCount = (s: Filters['severity']) => applyFilters(all, { ...filters, severity: s }).length
  const statusCount = (s: Filters['status']) => applyFilters(all, { ...filters, status: s }).length

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1 @min-[900px]:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            onKeyDown={(e) => e.key === 'Escape' && onChange({ query: '' })}
            placeholder="Search by ID, title, camera or location…"
            aria-label="Search investigations"
            className="h-9 bg-background pr-8 pl-8"
          />
          {filters.query && (
            <button type="button" aria-label="Clear search" onClick={() => onChange({ query: '' })} className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground">
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          Sort
          <select
            value={filters.sort}
            onChange={(e) => onChange({ sort: e.target.value as SortKey })}
            aria-label="Sort investigations"
            className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            <option value="recent">Most recent</option>
            <option value="severity">Severity</option>
            <option value="status">Status</option>
          </select>
        </label>
      </div>
      <Group
        label="Severity"
        value={filters.severity}
        onSelect={(severity) => onChange({ severity })}
        options={[{ value: 'all', label: 'All', count: severityCount('all') }, ...SEVERITY_ORDER.map((s) => ({ value: s, label: SEVERITY_META[s].label, count: severityCount(s) }))]}
      />
      <Group
        label="Status"
        value={filters.status}
        onSelect={(status) => onChange({ status })}
        options={[{ value: 'all', label: 'All', count: statusCount('all') }, ...STATUS_ORDER.map((s) => ({ value: s, label: STATUS_META[s].label, count: statusCount(s) }))]}
      />
    </div>
  )
}
