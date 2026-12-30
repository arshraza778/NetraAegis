import { CalendarRange, ChevronLeft, ChevronRight, TriangleAlert, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { CameraZone, Severity } from '@/features/dashboard/types'
import { SELECT_CLASS } from '@/features/event-history/lib/presentation'
import { cn } from '@/lib/utils'

import { hasActiveReportFilters, type ReportParamsPatch } from '../lib/params'
import { shiftDate, toDay } from '../lib/period'
import type { ReportFilters, ReportParams, ReportPeriod, ReportView } from '../types'

const VIEWS: { value: ReportView; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]
const SEVERITIES: Severity[] = ['high', 'medium', 'low', 'info']

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-[11px] font-medium text-muted-foreground">
      {label}
      {children}
    </label>
  )
}

interface ReportToolbarProps {
  params: ReportParams
  period: ReportPeriod
  now: number
  onChange: (patch: ReportParamsPatch) => void
}

export function ReportToolbar({ params, period, now, onChange }: ReportToolbarProps) {
  const custom = period.mode === 'custom'
  const filters = params.filters
  const anchor = toDay(period.start)
  // Leaving a custom range lands on its most recent day.
  const rangeEnd = toDay(period.end)

  const setFrom = (value: string) => onChange(value ? { from: value, to: params.to || value } : { from: '', to: '' })
  const setTo = (value: string) => onChange(value ? { to: value, from: params.from || value } : { from: '', to: '' })
  const go = (direction: -1 | 1) => onChange({ view: params.view, date: shiftDate(params.view, anchor, direction, now) })

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3" role="search" aria-label="Report period and filters">
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Report view" className="flex rounded-md border border-border p-0.5">
          {VIEWS.map((v) => (
            <button
              key={v.value}
              type="button"
              role="tab"
              aria-selected={!custom && params.view === v.value}
              onClick={() => onChange({ view: v.value, date: custom ? rangeEnd : params.date })}
              className={cn('h-8 rounded px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground', !custom && params.view === v.value && 'bg-primary-subtle text-accent-foreground')}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1" role="group" aria-label="Period">
          <Button variant="outline" size="icon" className="size-8" aria-label={`Previous ${params.view === 'daily' ? 'day' : params.view === 'weekly' ? 'week' : 'month'}`} disabled={custom} onClick={() => go(-1)}>
            <ChevronLeft />
          </Button>
          <p className="min-w-44 px-2 text-center text-sm font-medium" aria-live="polite" data-testid="period-label">{period.label}</p>
          <Button variant="outline" size="icon" className="size-8" aria-label={`Next ${params.view === 'daily' ? 'day' : params.view === 'weekly' ? 'week' : 'month'}`} disabled={custom} onClick={() => go(1)}>
            <ChevronRight />
          </Button>
          <Button variant="ghost" size="sm" disabled={!custom && !params.date} onClick={() => onChange({ view: params.view, date: '' })}>Today</Button>
        </div>
        {custom && <span className="rounded bg-primary-subtle px-2 py-1 text-[11px] font-medium text-accent-foreground" data-testid="custom-chip">Custom range</span>}
      </div>

      <div className="grid grid-cols-2 gap-3 @min-[760px]:grid-cols-5">
        <Field label="From">
          <Input type="date" value={params.from || (custom ? anchor : '')} onChange={(e) => setFrom(e.target.value)} aria-label="From date" aria-invalid={period.inverted} className="h-9 bg-background px-2" />
        </Field>
        <Field label="To">
          <Input type="date" value={params.to || (custom ? toDay(period.end) : '')} onChange={(e) => setTo(e.target.value)} aria-label="To date" aria-invalid={period.inverted} className="h-9 bg-background px-2" />
        </Field>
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
        <Field label="Severity">
          <select value={filters.severity} onChange={(e) => onChange({ severity: e.target.value as Severity | 'all' })} aria-label="Severity" className={SELECT_CLASS}>
            <option value="all">All severities</option>
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>{SEVERITY_META[s].label}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <p className="flex items-center gap-1.5"><CalendarRange className="size-3.5" /> Dates use your local time. Set From and To for a custom range, or use the tabs for a daily, weekly or monthly report.</p>
        {period.inverted && <p role="alert" className="flex items-center gap-1.5 text-warning"><TriangleAlert className="size-3.5" /> “From” is after “To”, so nothing can match.</p>}
        {period.clamped && <p role="status" className="flex items-center gap-1.5 text-warning"><TriangleAlert className="size-3.5" /> Ranges are limited to one year; the end date was shortened.</p>}
        <div className="ml-auto flex items-center gap-1">
          {custom && (
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => onChange({ view: params.view, date: rangeEnd })}>
              <X /> Clear range
            </Button>
          )}
          {hasActiveReportFilters(filters) && (
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => onChange({ camera: 'all', zone: 'all', severity: 'all' } satisfies ReportFilters)}>
              <X /> Clear filters
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
