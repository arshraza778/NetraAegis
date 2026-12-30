import { RotateCcw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { STATUS_META } from '@/features/dashboard/lib/presentation'
import type { CameraStatus } from '@/features/dashboard/types'
import { cn } from '@/lib/utils'

import { LAYER_LABELS, filtersAreDefault } from '../lib/filters'
import type { LayerKey, MapFilters } from '../types'
import { SectionCard } from './section-card'

const LAYER_ORDER: LayerKey[] = ['cameras', 'coverage', 'zones', 'restricted', 'portals', 'connections']

interface FilterPanelProps {
  filters: MapFilters
  counts: Record<CameraStatus, number>
  shownCameras: number
  totalCameras: number
  onToggleLayer: (layer: LayerKey) => void
  onToggleStatus: (status: CameraStatus) => void
  onReset: () => void
}

export function FilterPanel({ filters, counts, shownCameras, totalCameras, onToggleLayer, onToggleStatus, onReset }: FilterPanelProps) {
  return (
    <SectionCard
      title="Filters"
      action={
        <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={onReset} disabled={filtersAreDefault(filters)} aria-label="Reset filters">
          <RotateCcw className="size-3" /> Reset
        </Button>
      }
    >
      <ul className="space-y-0.5" aria-label="Map layers">
        {LAYER_ORDER.map((layer) => {
          const on = filters.layers[layer]
          return (
            <li key={layer}>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                onClick={() => onToggleLayer(layer)}
                className="flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className={cn(on ? 'text-foreground' : 'text-muted-foreground')}>{LAYER_LABELS[layer]}</span>
                <span aria-hidden className={cn('relative h-4 w-7 shrink-0 rounded-full transition-colors', on ? 'bg-primary' : 'bg-input')}>
                  <span className={cn('absolute top-0.5 size-3 rounded-full bg-white transition-all', on ? 'left-3.5' : 'left-0.5')} />
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <div className="mt-3 border-t border-border pt-3">
        <p className="mb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Camera status</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter cameras by status">
          {(['online', 'alert', 'offline'] as const).map((status) => {
            const on = filters.statuses[status]
            return (
              <button
                key={status}
                type="button"
                aria-pressed={on}
                onClick={() => onToggleStatus(status)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  on ? 'border-primary/40 bg-primary-subtle text-foreground' : 'border-border text-muted-foreground line-through hover:bg-accent',
                )}
              >
                <span className={cn('size-2 rounded-full', STATUS_META[status].dot)} />
                {STATUS_META[status].label}
                <span className="text-muted-foreground tabular-nums">{counts[status]}</span>
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground" aria-live="polite">
          Showing {filters.layers.cameras ? shownCameras : 0} of {totalCameras} cameras
        </p>
      </div>
    </SectionCard>
  )
}
