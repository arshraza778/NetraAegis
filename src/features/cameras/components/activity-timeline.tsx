import { useMemo, useState } from 'react'
import { Check, History } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EVENT_META, SEVERITY_META } from '@/features/dashboard/lib/presentation'
import { dashboardActions } from '@/features/dashboard/store'
import type { ActivityEvent, FeedFilter } from '@/features/dashboard/types'
import { formatRelative, formatShortTime } from '@/lib/format'
import { cn } from '@/lib/utils'

const FILTERS: { value: FeedFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'alert', label: 'Alerts' },
  { value: 'detection', label: 'AI' },
  { value: 'access', label: 'Access' },
  { value: 'system', label: 'System' },
]

const PAGE = 10

interface ActivityTimelineProps {
  events: ActivityEvent[]
  now: number
}

/** Vertical, filterable timeline of simulated events for one camera. */
export function ActivityTimeline({ events, now }: ActivityTimelineProps) {
  const [filter, setFilter] = useState<FeedFilter>('all')
  const [limit, setLimit] = useState(PAGE)

  const filtered = useMemo(
    () => (filter === 'all' ? events : events.filter((e) => e.type === filter)),
    [events, filter],
  )
  const shown = filtered.slice(0, limit)

  return (
    <section className="flex flex-col rounded-xl border border-border bg-card" aria-label="Activity timeline">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <History className="size-4 text-primary" />
          <h2 className="text-sm font-semibold">Activity timeline</h2>
          <Badge variant="muted" className="text-[10px]">Simulated</Badge>
        </div>
        <div className="flex items-center gap-1" role="tablist" aria-label="Filter timeline">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              role="tab"
              aria-selected={filter === f.value}
              onClick={() => {
                setFilter(f.value)
                setLimit(PAGE)
              }}
              className={cn(
                'h-7 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                filter === f.value && 'bg-primary-subtle text-accent-foreground',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      {shown.length === 0 ? (
        <p className="px-4 py-10 text-center text-xs text-muted-foreground">No events of this type for this camera.</p>
      ) : (
        <ol className="relative px-4 py-3">
          {/* Spine */}
          <span className="absolute top-5 bottom-5 left-[86px] w-px bg-border" aria-hidden />
          {shown.map((event) => {
            const meta = EVENT_META[event.type]
            const severity = SEVERITY_META[event.severity]
            const needsAck = event.type === 'alert' && !event.acknowledged
            return (
              <li key={event.id} className="relative flex gap-4 py-2">
                <time
                  className="w-14 shrink-0 pt-1 text-right font-mono text-[11px] text-muted-foreground tabular-nums"
                  dateTime={new Date(event.timestamp).toISOString()}
                >
                  {formatShortTime(event.timestamp)}
                </time>
                <span className={cn('relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ring-4 ring-card', severity.chip)}>
                  <meta.icon className="size-3" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-[13px] font-medium">{event.title}</p>
                    <span className="shrink-0 text-[10.5px] text-muted-foreground">{formatRelative(event.timestamp, now)}</span>
                  </div>
                  {event.description && <p className="text-xs text-muted-foreground">{event.description}</p>}
                  <div className="mt-1 flex items-center gap-2 text-[10.5px] text-muted-foreground">
                    <span>{meta.label}</span>
                    {event.severity !== 'info' && (
                      <span className={cn('rounded px-1.5 py-px', severity.chip)}>{severity.label}</span>
                    )}
                    {event.type === 'alert' &&
                      (needsAck ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="ml-auto h-6 px-2 text-[11px]"
                          onClick={() => dashboardActions.acknowledge(event.id)}
                        >
                          Acknowledge
                        </Button>
                      ) : (
                        <span className="ml-auto flex items-center gap-1">
                          <Check className="size-3" /> Acknowledged
                        </span>
                      ))}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {filtered.length > limit && (
        <div className="border-t border-border px-4 py-2">
          <Button variant="ghost" size="sm" className="w-full text-xs text-primary hover:text-primary" onClick={() => setLimit((l) => l + PAGE)}>
            Show older events ({filtered.length - limit} more)
          </Button>
        </div>
      )}
    </section>
  )
}
