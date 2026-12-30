import { useMemo } from 'react'
import { CalendarRange, Search, TriangleAlert, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ALERT_STATUS_META, ALERT_STATUSES } from '@/features/dashboard/lib/alert-status'
import { SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { CameraZone, Severity } from '@/features/dashboard/types'
import { isRangeInverted } from '@/features/event-history/lib/history'
import type { HistoryEntry } from '@/features/event-history/types'
import { SELECT_CLASS } from '@/features/event-history/lib/presentation'
import { cn } from '@/lib/utils'

import { alertFacetCounts, hasActiveAlertFilters, statusCounts } from '../lib/alerts'
import type { AlertFilters, AlertSort, AlertView } from '../types'

const SEVERITIES: Severity[] = ['high', 'medium', 'low', 'info']

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-1 text-[11px] font-medium text-muted-foreground', className)}>
      {label}
      {children}
    </label>
  )
}

interface AlertsToolbarProps {
  filters: AlertFilters
  alerts: HistoryEntry[]
  onChange: (patch: Partial<AlertFilters>) => void
  onClear: () => void
}

export function AlertsToolbar({ filters, alerts, onChange, onClear }: AlertsToolbarProps) {
  const counts = useMemo(() => statusCounts(alerts, filters), [alerts, filters])
  const facets = useMemo(
    () => ({
      camera: alertFacetCounts(alerts, filters, 'camera'),
      zone: alertFacetCounts(alerts, filters, 'zone'),
      severity: alertFacetCounts(alerts, filters, 'severity'),
    }),
    [alerts, filters],
  )
  const cameras = useMemo(() => {
    const seen = new Map<string, string>()
    for (const a of alerts) if (a.camera) seen.set(a.camera.id, a.camera.name)
    return [...seen].sort(([x], [y]) => x.localeCompare(y))
  }, [alerts])
  const inverted = isRangeInverted(filters)
  const n = (key: 'camera' | 'zone' | 'severity', value: string) => facets[key][value] ?? 0

  const tabs: { value: AlertView; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: counts.all },
    ...ALERT_STATUSES.map((s) => ({ value: s as AlertView, label: ALERT_STATUS_META[s].label, count: counts[s] })),
  ]

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3" role="search" aria-label="Alert filters">
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Alert views" className="flex rounded-md border border-border p-0.5">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={filters.status === tab.value}
              onClick={() => onChange({ status: tab.value })}
              className={cn(
                'flex h-8 items-center gap-1.5 rounded px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground',
                filters.status === tab.value && 'bg-primary-subtle text-accent-foreground',
              )}
            >
              {tab.label}
              <span className="font-mono text-[10.5px] tabular-nums opacity-70">{tab.count}</span>
            </button>
          ))}
        </div>
        <div className="relative min-w-52 flex-1 @min-[900px]:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            onKeyDown={(e) => e.key === 'Escape' && onChange({ query: '' })}
            placeholder="Search alerts, cameras or locations…"
            aria-label="Search alerts"
            className="h-9 bg-background pr-8 pl-8"
          />
          {filters.query && (
            <button type="button" aria-label="Clear search" onClick={() => onChange({ query: '' })} className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground">
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {hasActiveAlertFilters(filters) && (
            <Button variant="ghost" size="sm" onClick={onClear} className="text-muted-foreground">
              <X /> Clear filters
            </Button>
          )}
          <label className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
            Sort
            <select value={filters.sort} onChange={(e) => onChange({ sort: e.target.value as AlertSort })} aria-label="Sort alerts" className={cn(SELECT_CLASS, 'h-9 w-auto text-xs')}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="severity">Severity</option>
            </select>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 @min-[760px]:grid-cols-3">
        <Field label="From" className="col-span-2 @min-[760px]:col-span-1">
          <Input type="datetime-local" value={filters.from} onChange={(e) => onChange({ from: e.target.value })} aria-label="From date and time" aria-invalid={inverted} className="h-9 bg-background px-2" />
        </Field>
        <Field label="To" className="col-span-2 @min-[760px]:col-span-1">
          <Input type="datetime-local" value={filters.to} onChange={(e) => onChange({ to: e.target.value })} aria-label="To date and time" aria-invalid={inverted} className="h-9 bg-background px-2" />
        </Field>
        <Field label="Camera">
          <select value={filters.camera} onChange={(e) => onChange({ camera: e.target.value })} aria-label="Camera" className={SELECT_CLASS}>
            <option value="all">All cameras ({n('camera', 'all')})</option>
            {cameras.map(([id, name]) => (
              <option key={id} value={id}>{id} · {name} ({n('camera', id)})</option>
            ))}
            {filters.camera !== 'all' && !cameras.some(([id]) => id === filters.camera) && <option value={filters.camera}>{filters.camera} (0)</option>}
          </select>
        </Field>
        <Field label="Zone">
          <select value={filters.zone} onChange={(e) => onChange({ zone: e.target.value as CameraZone | 'all' })} aria-label="Zone" className={SELECT_CLASS}>
            <option value="all">All zones ({n('zone', 'all')})</option>
            {(Object.keys(ZONE_LABELS) as CameraZone[]).map((z) => (
              <option key={z} value={z}>{ZONE_LABELS[z]} ({n('zone', z)})</option>
            ))}
          </select>
        </Field>
        <Field label="Severity">
          <select value={filters.severity} onChange={(e) => onChange({ severity: e.target.value as Severity | 'all' })} aria-label="Severity" className={SELECT_CLASS}>
            <option value="all">All severities ({n('severity', 'all')})</option>
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>{SEVERITY_META[s].label} ({n('severity', s)})</option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select value={filters.status} onChange={(e) => onChange({ status: e.target.value as AlertView })} aria-label="Status" className={SELECT_CLASS}>
            <option value="all">All statuses ({counts.all})</option>
            {ALERT_STATUSES.map((s) => (
              <option key={s} value={s}>{ALERT_STATUS_META[s].label} ({counts[s]})</option>
            ))}
          </select>
        </Field>
      </div>

      {inverted && (
        <p role="alert" className="flex items-center gap-1.5 text-[11px] text-warning"><TriangleAlert className="size-3.5" /> “From” is after “To”, so no alerts can match.</p>
      )}
      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><CalendarRange className="size-3.5" /> Date filters use your local time.</p>
    </div>
  )
}
