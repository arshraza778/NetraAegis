import { Search, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { CameraZone } from '@/features/dashboard/types'
import { SELECT_CLASS } from '@/features/event-history/lib/presentation'

import { typeOptions } from '../lib/labels'
import { hasActiveFilters } from '../lib/params'
import type { MemoryFilters, MemoryTab } from '../types'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-[11px] font-medium text-muted-foreground">
      {label}
      {children}
    </label>
  )
}

interface MemoryToolbarProps {
  tab: MemoryTab
  filters: MemoryFilters
  onChange: (patch: Partial<MemoryFilters>) => void
  onClear: () => void
}

export function MemoryToolbar({ tab, filters, onChange, onClear }: MemoryToolbarProps) {
  const types = typeOptions(tab)
  const inverted = filters.from !== '' && filters.to !== '' && filters.from > filters.to
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3" role="search" aria-label="Memory filters">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 @min-[900px]:max-w-lg">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            onKeyDown={(e) => e.key === 'Escape' && onChange({ query: '' })}
            placeholder="Search memory, cameras, zones, events…"
            aria-label="Search memory"
            className="h-9 bg-background pr-8 pl-8"
          />
          {filters.query && (
            <button type="button" aria-label="Clear search" onClick={() => onChange({ query: '' })} className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground">
              <X className="size-3.5" />
            </button>
          )}
        </div>
        {hasActiveFilters(filters) && (
          <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground" onClick={onClear}>
            <X /> Clear filters
          </Button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 @min-[760px]:grid-cols-5">
        <Field label="Camera">
          <select value={filters.camera} onChange={(e) => onChange({ camera: e.target.value })} aria-label="Camera" className={SELECT_CLASS}>
            <option value="all">All cameras</option>
            {DEMO_CAMERAS.map((c) => (
              <option key={c.id} value={c.id}>{c.id} · {c.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Zone">
          <select value={filters.zone} onChange={(e) => onChange({ zone: e.target.value as CameraZone | 'all' })} aria-label="Zone" className={SELECT_CLASS}>
            <option value="all">All zones</option>
            {(Object.keys(ZONE_LABELS) as CameraZone[]).map((z) => (
              <option key={z} value={z}>{ZONE_LABELS[z]}</option>
            ))}
          </select>
        </Field>
        <Field label="Memory type">
          <select value={types.some((t) => t.value === filters.type) ? filters.type : 'all'} onChange={(e) => onChange({ type: e.target.value })} aria-label="Memory type" className={SELECT_CLASS}>
            <option value="all">All types</option>
            {types.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </Field>
        <Field label="From date">
          <Input type="date" value={filters.from} onChange={(e) => onChange({ from: e.target.value })} aria-label="From date" aria-invalid={inverted} className="h-9 bg-background px-2 text-foreground" />
        </Field>
        <Field label="To date">
          <Input type="date" value={filters.to} onChange={(e) => onChange({ to: e.target.value })} aria-label="To date" aria-invalid={inverted} className="h-9 bg-background px-2 text-foreground" />
        </Field>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Dates narrow which existing events are used as evidence, so patterns are recounted. Declared zones, cameras and routes always stay listed.
        {inverted && <span role="alert" className="ml-1 text-warning">“From” is after “To”, so no evidence matches.</span>}
      </p>
    </div>
  )
}
