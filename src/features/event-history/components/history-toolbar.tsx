import { useMemo } from 'react'
import { CalendarRange, LayoutList, Rows3, Search, TriangleAlert, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { EVENT_META, SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { CameraZone, EventType, Severity } from '@/features/dashboard/types'
import { cn } from '@/lib/utils'

import { facetCounts, hasActiveFilters, isRangeInverted } from '../lib/history'
import { SELECT_CLASS } from '../lib/presentation'
import type { FacetKey, HistoryEntry, HistoryFilters, HistoryView } from '../types'

interface HistoryToolbarProps {
  filters: HistoryFilters
  entries: HistoryEntry[]
  view: HistoryView
  onChange: (patch: Partial<HistoryFilters>) => void
  onView: (view: HistoryView) => void
  onClear: () => void
}

const SEVERITIES: Severity[] = ['high', 'medium', 'low', 'info']

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-1 text-[11px] font-medium text-muted-foreground', className)}>
      {label}
      {children}
    </label>
  )
}

export function HistoryToolbar({ filters, entries, view, onChange, onView, onClear }: HistoryToolbarProps) {
  // Faceted counts: each filter shows what it would return given all the other filters.
  const counts = useMemo(() => {
    const keys: FacetKey[] = ['camera', 'zone', 'type', 'severity', 'source']
    return Object.fromEntries(keys.map((key) => [key, facetCounts(entries, filters, key)])) as Record<FacetKey, Record<string, number>>
  }, [entries, filters])

  const n = (key: FacetKey, value: string) => counts[key][value] ?? 0
  const label = (text: string, key: FacetKey, value: string) => `${text} (${n(key, value)})`
  const inverted = isRangeInverted(filters)

  const bounds = useMemo(() => {
    if (!entries.length) return undefined
    const times = entries.map((e) => e.event.timestamp)
    const fmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
    return `${fmt.format(Math.min(...times))} to ${fmt.format(Math.max(...times))}`
  }, [entries])

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3" role="search" aria-label="Event history filters">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1 @min-[900px]:max-w-lg">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            onKeyDown={(e) => e.key === 'Escape' && onChange({ query: '' })}
            placeholder="Search events, cameras, locations or investigations…"
            aria-label="Search event history"
            className="h-9 bg-background pr-8 pl-8"
          />
          {filters.query && (
            <button type="button" aria-label="Clear search" onClick={() => onChange({ query: '' })} className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground">
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {hasActiveFilters(filters) && (
            <Button variant="ghost" size="sm" onClick={onClear} className="text-muted-foreground">
              <X /> Clear filters
            </Button>
          )}
          <div className="flex rounded-md border border-border p-0.5" role="group" aria-label="View">
            {([['timeline', 'Timeline', LayoutList], ['table', 'Table', Rows3]] as const).map(([value, text, Icon]) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => onView(value)}
                className={cn(
                  'flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground',
                  view === value && 'bg-primary-subtle text-accent-foreground',
                )}
              >
                <Icon className="size-3.5" /> {text}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 @min-[760px]:grid-cols-4">
        <Field label="From" className="col-span-2 @min-[760px]:col-span-1">
          <Input type="datetime-local" value={filters.from} onChange={(e) => onChange({ from: e.target.value })} aria-label="From date and time" aria-invalid={inverted} className="h-9 bg-background px-2" />
        </Field>
        <Field label="To" className="col-span-2 @min-[760px]:col-span-1">
          <Input type="datetime-local" value={filters.to} onChange={(e) => onChange({ to: e.target.value })} aria-label="To date and time" aria-invalid={inverted} className="h-9 bg-background px-2" />
        </Field>
        <Field label="Camera">
          <select value={filters.camera} onChange={(e) => onChange({ camera: e.target.value })} aria-label="Camera" className={SELECT_CLASS}>
            <option value="all">{label('All cameras', 'camera', 'all')}</option>
            {DEMO_CAMERAS.map((c) => (
              <option key={c.id} value={c.id}>{label(`${c.id} · ${c.name}`, 'camera', c.id)}</option>
            ))}
            <option value="none">{label('No camera (site-wide)', 'camera', 'none')}</option>
          </select>
        </Field>
        <Field label="Zone">
          <select value={filters.zone} onChange={(e) => onChange({ zone: e.target.value as CameraZone | 'all' })} aria-label="Zone" className={SELECT_CLASS}>
            <option value="all">{label('All zones', 'zone', 'all')}</option>
            {(Object.keys(ZONE_LABELS) as CameraZone[]).map((z) => (
              <option key={z} value={z}>{label(ZONE_LABELS[z], 'zone', z)}</option>
            ))}
          </select>
        </Field>
        <Field label="Event type">
          <select value={filters.type} onChange={(e) => onChange({ type: e.target.value as EventType | 'all' })} aria-label="Event type" className={SELECT_CLASS}>
            <option value="all">{label('All types', 'type', 'all')}</option>
            {(Object.keys(EVENT_META) as EventType[]).map((t) => (
              <option key={t} value={t}>{label(EVENT_META[t].label, 'type', t)}</option>
            ))}
          </select>
        </Field>
        <Field label="Severity">
          <select value={filters.severity} onChange={(e) => onChange({ severity: e.target.value as Severity | 'all' })} aria-label="Severity" className={SELECT_CLASS}>
            <option value="all">{label('All severities', 'severity', 'all')}</option>
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>{label(SEVERITY_META[s].label, 'severity', s)}</option>
            ))}
          </select>
        </Field>
        <Field label="Source">
          <select value={filters.source} onChange={(e) => onChange({ source: e.target.value as HistoryFilters['source'] })} aria-label="Source" className={SELECT_CLASS}>
            <option value="all">{label('All sources', 'source', 'all')}</option>
            <option value="simulated">{label('Simulated', 'source', 'simulated')}</option>
            <option value="observed">{label('Real observations', 'source', 'observed')}</option>
          </select>
        </Field>
        <Field label="Order">
          <select value={filters.order} onChange={(e) => onChange({ order: e.target.value as HistoryFilters['order'] })} aria-label="Chronological order" className={SELECT_CLASS}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        {bounds && (
          <p className="flex items-center gap-1.5"><CalendarRange className="size-3.5" /> History available: {bounds}</p>
        )}
        {inverted && (
          <p role="alert" className="flex items-center gap-1.5 text-warning"><TriangleAlert className="size-3.5" /> “From” is after “To”, so no events can match.</p>
        )}
      </div>
    </div>
  )
}
