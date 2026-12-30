import { Check, ChevronRight, FileSearch, Video } from 'lucide-react'
import { Link } from 'react-router-dom'

import { getAlertStatus } from '@/features/dashboard/lib/alert-status'
import { EVENT_META, SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { formatTableDate } from '../lib/presentation'
import type { HistoryEntry } from '../types'
import { SourceBadge } from './source-badge'

interface EventTableProps {
  entries: HistoryEntry[]
  selectedId: string | null
  onOpen: (eventId: string) => void
}

export function EventTable({ entries, selectedId, onOpen }: EventTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full min-w-[1240px] text-left text-sm" aria-label="Event history">
        <thead className="border-b border-border text-[11px] tracking-wider text-muted-foreground uppercase">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Date</th>
            <th scope="col" className="px-2 py-3 font-medium">Time</th>
            <th scope="col" className="px-4 py-3 font-medium">Event</th>
            <th scope="col" className="px-4 py-3 font-medium">Type</th>
            <th scope="col" className="px-4 py-3 font-medium">Camera</th>
            <th scope="col" className="px-4 py-3 font-medium">Zone</th>
            <th scope="col" className="px-4 py-3 font-medium">Severity</th>
            <th scope="col" className="px-4 py-3 font-medium">Source</th>
            <th scope="col" className="px-4 py-3 font-medium">Investigation</th>
            <th className="w-8 px-2 py-3" aria-hidden />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {entries.map(({ event, camera, zone, source, investigationId, investigationRole }) => {
            const meta = EVENT_META[event.type]
            const severity = SEVERITY_META[event.severity]
            return (
              <tr
                key={event.id}
                data-testid="table-event"
                data-origin={source.origin}
                onClick={() => onOpen(event.id)}
                className={cn('group cursor-pointer transition-colors hover:bg-surface-raised', selectedId === event.id && 'bg-primary-subtle/50')}
              >
                <td className="px-4 py-2.5 font-mono text-xs whitespace-nowrap text-muted-foreground">{formatTableDate(event.timestamp)}</td>
                <td className="px-2 py-2.5 font-mono text-xs whitespace-nowrap tabular-nums">{formatTime(event.timestamp)}</td>
                <td className="max-w-[320px] px-4 py-2.5">
                  <button type="button" onClick={(e) => { e.stopPropagation(); onOpen(event.id) }} className="text-left font-medium group-hover:text-primary focus-visible:underline focus-visible:outline-none">
                    {event.title}
                  </button>
                  <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="font-mono">{event.id}</span>
                    {event.type === 'alert' && (event.resolved ? <span className="flex items-center gap-0.5 text-success"><Check className="size-3" /> Resolved</span> : getAlertStatus(event) === 'acknowledged' ? <span className="flex items-center gap-0.5 text-success"><Check className="size-3" /> Ack</span> : <span className="text-warning">Awaiting review</span>)}
                  </p>
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 text-xs"><meta.icon className="size-3.5 text-muted-foreground" /> {meta.label}</span>
                </td>
                <td className="px-4 py-2.5 text-xs">
                  {camera ? (
                    <Link to={`/cameras/${camera.id}`} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1.5 hover:text-primary focus-visible:text-primary focus-visible:outline-none">
                      <Video className="size-3.5 text-muted-foreground" />
                      <span><span className="font-mono">{camera.id}</span><span className="block text-[11px] text-muted-foreground">{camera.name}</span></span>
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">No camera</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-xs whitespace-nowrap text-muted-foreground">{zone ? ZONE_LABELS[zone] : 'Site-wide'}</td>
                <td className="px-4 py-2.5">
                  <span className={cn('inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium', severity.chip)}>
                    <span className={cn('size-1.5 rounded-full', severity.dot)} aria-hidden /> {severity.label}
                  </span>
                </td>
                <td className="px-4 py-2.5"><SourceBadge source={source} /></td>
                <td className="px-4 py-2.5 text-xs whitespace-nowrap">
                  {investigationId ? (
                    <Link to={`/investigations/${investigationId}`} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 font-mono text-accent-foreground hover:text-primary focus-visible:outline-none">
                      <FileSearch className="size-3.5" /> {investigationId}
                      {investigationRole === 'related' && <span className="font-sans text-muted-foreground" title="A related event in this investigation, kept for context">· related</span>}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">None</span>
                  )}
                </td>
                <td className="px-2 py-2.5 text-muted-foreground"><ChevronRight className="size-4 group-hover:text-primary" /></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
