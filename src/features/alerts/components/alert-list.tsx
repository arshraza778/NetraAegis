import { Check, FileSearch, Video } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { getAlertStatus } from '@/features/dashboard/lib/alert-status'
import { SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import { SourceBadge } from '@/features/event-history/components/source-badge'
import type { HistoryEntry } from '@/features/event-history/types'
import { formatDate, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { alertActions } from '../store'
import { AlertStatusBadge } from './alert-status-badge'

interface AlertListProps {
  alerts: HistoryEntry[]
  selectedId: string | null
  onOpen: (eventId: string) => void
}

export function AlertList({ alerts, selectedId, onOpen }: AlertListProps) {
  return (
    <ul className="flex flex-col gap-2" aria-label="Alerts">
      {alerts.map(({ event, camera, zone, source, investigationId }) => {
        const status = getAlertStatus(event)
        const severity = SEVERITY_META[event.severity]
        return (
          <li
            key={event.id}
            data-testid="alert-row"
            data-status={status}
            data-severity={event.severity}
            data-origin={source.origin}
            onClick={() => onOpen(event.id)}
            className={cn(
              'group flex cursor-pointer gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:bg-surface-raised',
              selectedId === event.id && 'border-primary/50 bg-primary-subtle/40',
              status === 'resolved' && 'opacity-80',
            )}
          >
            <span className={cn('w-1 shrink-0 self-stretch rounded-full', severity.dot)} aria-hidden />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <button type="button" onClick={(e) => { e.stopPropagation(); onOpen(event.id) }} className="text-left text-sm font-medium group-hover:text-primary focus-visible:underline focus-visible:outline-none">
                  {event.title}
                </button>
                <span className={cn('rounded px-1.5 py-px text-[10.5px] font-medium', severity.chip)}>{severity.label}</span>
                <AlertStatusBadge status={status} />
                <SourceBadge source={source} />
              </div>
              {event.description && <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{event.description}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                {camera ? (
                  <Link to={`/cameras/${camera.id}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 hover:text-primary focus-visible:text-primary focus-visible:outline-none">
                    <Video className="size-3" /> <span className="font-mono">{camera.id}</span> · {camera.name}
                  </Link>
                ) : (
                  <span>No camera</span>
                )}
                {zone && <span>{ZONE_LABELS[zone]}</span>}
                <time className="font-mono" dateTime={new Date(event.timestamp).toISOString()}>{formatDate(event.timestamp)} · {formatTime(event.timestamp)}</time>
                {investigationId && (
                  <Link to={`/investigations/${investigationId}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 text-accent-foreground hover:text-primary focus-visible:outline-none">
                    <FileSearch className="size-3" /> <span className="font-mono">{investigationId}</span>
                  </Link>
                )}
              </div>
            </div>
            {status === 'active' && (
              <Button size="sm" variant="outline" className="shrink-0 self-start" onClick={(e) => { e.stopPropagation(); alertActions.acknowledge(event.id) }}>
                <Check /> Acknowledge
              </Button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
