import { LayoutGrid, List, Search, X } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { CameraZone } from '@/features/dashboard/types'
import { cn } from '@/lib/utils'

import { matchesConnection, matchesQuery } from '../lib/use-camera-filters'
import type { CameraFilters, ConnectionFilter, DirectoryView } from '../types'

interface DirectoryToolbarProps {
  filters: CameraFilters
  view: DirectoryView
  onChange: (patch: Partial<CameraFilters> & { view?: DirectoryView }) => void
}

const ZONES = Object.keys(ZONE_LABELS) as CameraZone[]

const CONNECTION_OPTIONS: { value: ConnectionFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'online', label: 'Online' },
  { value: 'offline', label: 'Offline' },
]

export function DirectoryToolbar({ filters, view, onChange }: DirectoryToolbarProps) {
  // Faceted counts: each control counts what it would show given the *other* filters.
  const zoneCount = (zone: CameraZone | 'all') =>
    DEMO_CAMERAS.filter(
      (c) =>
        matchesQuery(c, filters.query) &&
        matchesConnection(c, filters.connection) &&
        (zone === 'all' || c.zone === zone),
    ).length

  const connectionCount = (connection: ConnectionFilter) =>
    DEMO_CAMERAS.filter(
      (c) =>
        matchesQuery(c, filters.query) &&
        (filters.zone === 'all' || c.zone === filters.zone) &&
        matchesConnection(c, connection),
    ).length

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3">
      <div className="flex flex-wrap items-center gap-2">
        {/* Search */}
        <div className="relative min-w-56 flex-1 @min-[900px]:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            onKeyDown={(e) => e.key === 'Escape' && onChange({ query: '' })}
            placeholder="Search by name, ID or location…"
            aria-label="Search cameras by name, ID or location"
            className="h-9 bg-background pr-8 pl-8"
          />
          {filters.query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onChange({ query: '' })}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Connection status */}
        <div className="flex items-center rounded-md border border-border bg-background p-0.5" role="radiogroup" aria-label="Connection status">
          {CONNECTION_OPTIONS.map((o) => {
            const selected = filters.connection === o.value
            return (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange({ connection: o.value })}
                className={cn(
                  'flex h-8 items-center gap-1.5 rounded-[5px] px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground',
                  selected && 'bg-primary-subtle text-accent-foreground',
                )}
              >
                {o.value !== 'all' && (
                  <span className={cn('size-1.5 rounded-full', o.value === 'online' ? 'bg-success' : 'bg-muted-foreground')} />
                )}
                {o.label}
                <span className="font-mono text-[10.5px] opacity-70 tabular-nums">{connectionCount(o.value)}</span>
              </button>
            )
          })}
        </div>

        {/* View toggle */}
        <div className="ml-auto flex items-center rounded-md border border-border bg-background p-0.5" role="radiogroup" aria-label="Directory view">
          {([
            { value: 'grid', label: 'Grid view', icon: LayoutGrid },
            { value: 'list', label: 'List view', icon: List },
          ] as const).map((v) => (
            <button
              key={v.value}
              type="button"
              role="radio"
              aria-checked={view === v.value}
              aria-label={v.label}
              title={v.label}
              onClick={() => onChange({ view: v.value })}
              className={cn(
                'flex size-8 items-center justify-center rounded-[5px] text-muted-foreground transition-colors hover:text-foreground',
                view === v.value && 'bg-primary-subtle text-primary hover:text-primary',
              )}
            >
              <v.icon className="size-4" />
            </button>
          ))}
        </div>
      </div>

      {/* Location */}
      <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Location">
        <span className="mr-1 text-xs text-muted-foreground">Location</span>
        {(['all', ...ZONES] as const).map((zone) => {
          const selected = filters.zone === zone
          const count = zoneCount(zone)
          return (
            <button
              key={zone}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange({ zone })}
              className={cn(
                'flex h-7 items-center gap-1.5 rounded-full border border-border px-3 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground',
                selected && 'border-primary/50 bg-primary-subtle text-accent-foreground',
                count === 0 && !selected && 'opacity-50',
              )}
            >
              {zone === 'all' ? 'All locations' : ZONE_LABELS[zone]}
              <span className="font-mono text-[10.5px] opacity-70 tabular-nums">{count}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
