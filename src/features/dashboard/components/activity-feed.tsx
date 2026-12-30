import { useMemo } from 'react'
import { Check, Pause, Play } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useNow } from '@/hooks/use-now'
import { formatRelative, formatShortTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { getCamera } from '../data/demo-data'
import { EVENT_META, SEVERITY_META } from '../lib/presentation'
import { dashboardActions, useDashboard } from '../store'
import type { ActivityEvent, FeedFilter } from '../types'

const FILTERS: { value: FeedFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'alert', label: 'Alerts' },
  { value: 'detection', label: 'AI' },
  { value: 'access', label: 'Access' },
  { value: 'system', label: 'System' },
]

export function ActivityFeed({ className }: { className?: string }) {
  const events = useDashboard((s) => s.events)
  const filter = useDashboard((s) => s.feedFilter)
  const live = useDashboard((s) => s.feedLive)
  const now = useNow(15_000)

  const filtered = useMemo(
    () => (filter === 'all' ? events : events.filter((e) => e.type === filter)),
    [events, filter],
  )
  const openAlerts = useMemo(
    () => events.filter((e) => e.type === 'alert' && !e.acknowledged).length,
    [events],
  )

  return (
    <section className={cn('flex min-h-0 flex-col rounded-xl border border-border bg-card', className)} aria-label="Recent activity">
      <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">Recent activity</h2>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 px-2 text-xs text-muted-foreground"
          onClick={() => dashboardActions.setFeedLive(!live)}
          aria-pressed={live}
        >
          {live ? (
            <>
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full rounded-full bg-success opacity-75 motion-safe:animate-ping" />
                <span className="relative inline-flex size-1.5 rounded-full bg-success" />
              </span>
              Live <Pause className="size-3.5" />
            </>
          ) : (
            <>
              Paused <Play className="size-3.5" />
            </>
          )}
        </Button>
      </header>

      <div className="flex items-center gap-1 border-b border-border px-3 py-2" role="tablist" aria-label="Filter activity">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={filter === f.value}
            onClick={() => dashboardActions.setFeedFilter(f.value)}
            className={cn(
              'flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
              filter === f.value && 'bg-primary-subtle text-accent-foreground',
            )}
          >
            {f.label}
            {f.value === 'alert' && openAlerts > 0 && (
              <span className="rounded-full bg-destructive px-1.5 text-[10px] leading-4 font-semibold text-white tabular-nums">
                {openAlerts}
              </span>
            )}
          </button>
        ))}
      </div>

      <ol className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
        {filtered.length === 0 && (
          <li className="px-4 py-10 text-center text-xs text-muted-foreground">No events in this category.</li>
        )}
        {filtered.map((event) => (
          <FeedItem key={event.id} event={event} now={now} />
        ))}
      </ol>
      <p className="border-t border-border px-4 py-2 text-[10.5px] text-muted-foreground">
        Simulated events · a new demo event arrives every few seconds while live
      </p>
    </section>
  )
}

function FeedItem({ event, now }: { event: ActivityEvent; now: number }) {
  const meta = EVENT_META[event.type]
  const severity = SEVERITY_META[event.severity]
  const camera = getCamera(event.cameraId)
  const needsAck = event.type === 'alert' && !event.acknowledged

  return (
    <li
      className={cn(
        'flex gap-3 px-4 py-3 transition-colors motion-safe:animate-in motion-safe:fade-in-0',
        needsAck && 'bg-destructive/[0.04]',
      )}
    >
      <div className={cn('mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md', severity.chip)}>
        <meta.icon className="size-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-[13px] font-medium text-foreground">{event.title}</p>
          <time
            className="shrink-0 font-mono text-[10.5px] text-muted-foreground tabular-nums"
            dateTime={new Date(event.timestamp).toISOString()}
            title={formatShortTime(event.timestamp)}
          >
            {formatRelative(event.timestamp, now)}
          </time>
        </div>
        {event.description && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{event.description}</p>}
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {camera && (
            <button
              type="button"
              onClick={() => dashboardActions.selectCamera(camera.id)}
              className="rounded font-mono text-[11px] text-primary hover:underline"
            >
              {camera.id} · {camera.name}
            </button>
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
              <span className="ml-auto flex items-center gap-1 text-[11px] text-muted-foreground">
                <Check className="size-3" /> {event.resolved ? 'Resolved' : 'Acknowledged'}
              </span>
            ))}
        </div>
      </div>
    </li>
  )
}
