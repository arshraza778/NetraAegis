import { Check, ChevronRight, FileSearch, Video } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { getAlertStatus } from '@/features/dashboard/lib/alert-status'
import { EVENT_META, SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { groupByDay } from '../lib/history'
import { formatFullDate } from '../lib/presentation'
import type { HistoryEntry } from '../types'
import { SourceBadge } from './source-badge'

interface EventTimelineProps {
  entries: HistoryEntry[]
  total: number
  /** How many events each "load more" adds */
  step: number
  selectedId: string | null
  onOpen: (eventId: string) => void
  onLoadMore: () => void
}

/** Chronological, day-grouped timeline. Loads in increments rather than rendering everything. */
export function EventTimeline({ entries, total, step, selectedId, onOpen, onLoadMore }: EventTimelineProps) {
  const groups = groupByDay(entries)
  const remaining = total - entries.length

  return (
    <section aria-label="Event timeline" className="rounded-xl border border-border bg-card">
      {groups.map((group) => (
        <div key={group.key}>
          <h2 className="sticky top-0 z-20 flex items-center gap-2 border-b border-border bg-card/95 px-4 py-2 text-xs font-semibold backdrop-blur first:rounded-t-xl">
            {formatFullDate(group.timestamp)}
            <span className="ml-auto font-mono text-[11px] font-normal text-muted-foreground">{group.entries.length} shown</span>
          </h2>
          <ol className="relative px-4 py-2">
            <span className="absolute top-4 bottom-4 left-[88px] w-px bg-border" aria-hidden />
            {group.entries.map(({ event, camera, zone, source, investigationId, investigationRole }) => {
              const meta = EVENT_META[event.type]
              const severity = SEVERITY_META[event.severity]
              const alertStatus = event.type === 'alert' ? getAlertStatus(event) : undefined
              return (
                <li
                  key={event.id}
                  data-testid="timeline-event"
                  data-origin={source.origin}
                  onClick={() => onOpen(event.id)}
                  className={cn(
                    'group relative flex cursor-pointer gap-3 rounded-lg py-2 pr-2 -mx-2 pl-2 transition-colors hover:bg-surface-raised',
                    selectedId === event.id && 'bg-primary-subtle/50',
                  )}
                >
                  <time className="w-[68px] shrink-0 pt-1 text-right font-mono text-[11px] text-muted-foreground tabular-nums" dateTime={new Date(event.timestamp).toISOString()}>
                    {formatTime(event.timestamp)}
                  </time>
                  <span className={cn('relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ring-4 ring-card', severity.chip, source.origin === 'simulated' && 'outline-dashed outline-1 outline-offset-2 outline-warning/40')}>
                    <meta.icon className="size-3" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <button type="button" onClick={(e) => { e.stopPropagation(); onOpen(event.id) }} className="text-left text-[13px] font-medium group-hover:text-primary focus-visible:underline focus-visible:outline-none">
                        {event.title}
                      </button>
                      <span className={cn('rounded px-1.5 py-px text-[10.5px]', severity.chip)}>{severity.label}</span>
                      {alertStatus === 'active' && <span className="rounded bg-warning/15 px-1.5 py-px text-[10.5px] text-amber-300">Awaiting review</span>}
                      {(alertStatus === 'acknowledged' || alertStatus === 'resolved') && (
                        <span className="flex items-center gap-1 text-[10.5px] text-success"><Check className="size-3" /> {alertStatus === 'resolved' ? 'Resolved' : 'Acknowledged'}</span>
                      )}
                    </div>
                    {event.description && <p className="text-xs text-muted-foreground">{event.description}</p>}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground">
                      <span>{meta.label}</span>
                      {camera ? (
                        <Link to={`/cameras/${camera.id}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 hover:text-primary focus-visible:text-primary focus-visible:outline-none">
                          <Video className="size-3" /> <span className="font-mono">{camera.id}</span> · {camera.name}
                        </Link>
                      ) : (
                        <span>No camera · site-wide</span>
                      )}
                      {zone && <span>{ZONE_LABELS[zone]}</span>}
                      {investigationId && (
                        <Link to={`/investigations/${investigationId}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 text-accent-foreground hover:text-primary focus-visible:outline-none">
                          <FileSearch className="size-3" /> <span className="font-mono">{investigationId}</span>
                          {investigationRole === 'related' && <span className="text-muted-foreground" title="A related event in this investigation, kept for context">· related</span>}
                        </Link>
                      )}
                      <SourceBadge source={source} className="px-1.5 py-0" />
                    </div>
                  </div>
                  <ChevronRight className="mt-1.5 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                </li>
              )
            })}
          </ol>
        </div>
      ))}

      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          Showing <span className="font-mono text-foreground">{entries.length}</span> of <span className="font-mono text-foreground">{total}</span> events
        </p>
        {remaining > 0 ? (
          <Button variant="outline" size="sm" onClick={onLoadMore}>
            Load {Math.min(remaining, step)} more
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">End of history</span>
        )}
      </div>
    </section>
  )
}
