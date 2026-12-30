import { useMemo, useState } from 'react'

import { EVENT_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { EventType } from '@/features/dashboard/types'
import type { HistoryEntry } from '@/features/event-history/types'
import { cn } from '@/lib/utils'

import { buildHeatmap, ZONE_ORDER } from '../lib/heatmap'

const TYPES: (EventType | 'all')[] = ['all', 'alert', 'detection', 'access', 'system']

/** Existing events counted by zone (rows) and local hour of day (columns), for any event type. */
export function Heatmap({ scoped }: { scoped: HistoryEntry[] }) {
  const [type, setType] = useState<EventType | 'all'>('all')
  const map = useMemo(() => buildHeatmap(scoped, type), [scoped, type])
  const at = (zone: string, hour: number) => map.cells.find((c) => c.zone === zone && c.hour === hour)?.count ?? 0

  return (
    <section aria-label="Activity by time, location and event type" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4" data-testid="heatmap">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Activity by time and location</h3>
          <p className="text-[11px] text-muted-foreground">Existing events per zone and hour of day (your local time). Darker means more events.</p>
        </div>
        <div role="group" aria-label="Event type" className="flex flex-wrap gap-1">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => setType(t)}
              className={cn('h-7 rounded-md border border-border px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground', type === t && 'border-primary/40 bg-primary-subtle text-accent-foreground')}
            >
              {t === 'all' ? 'All types' : EVENT_META[t].label}
            </button>
          ))}
        </div>
      </div>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[640px] table-fixed border-separate border-spacing-0.5 text-[10px]" aria-label="Events by zone and hour">
          <thead>
            <tr>
              <th className="w-24 sm:w-28" />
              {Array.from({ length: 24 }, (_, h) => (
                <th key={h} scope="col" className="font-normal text-muted-foreground">{h % 3 === 0 ? String(h).padStart(2, '0') : ''}<span className="sr-only">{String(h).padStart(2, '0')}:00</span></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ZONE_ORDER.map((zone) => (
              <tr key={zone}>
                <th scope="row" className="pr-2 text-right text-[11px] font-normal text-muted-foreground">{ZONE_LABELS[zone]}</th>
                {Array.from({ length: 24 }, (_, h) => {
                  const n = at(zone, h)
                  return (
                    <td
                      key={h}
                      title={`${ZONE_LABELS[zone]}, ${String(h).padStart(2, '0')}:00: ${n} event${n === 1 ? '' : 's'}`}
                      data-count={n}
                      className="h-7 rounded-sm text-center font-mono text-[10px] text-white/90"
                      style={{ background: n ? `rgba(139, 92, 246, ${0.2 + 0.8 * (n / map.max)})` : 'rgba(148,163,184,0.08)' }}
                    >
                      {n || ''}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-muted-foreground" data-testid="heatmap-note">
        {map.total} events placed in a zone{map.unplaced ? `; ${map.unplaced} with no camera are not shown` : ''}. The retained records are shorter than a day, so this shows when activity happened in that window, not a daily routine.
      </p>
    </section>
  )
}
