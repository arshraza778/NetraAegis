import { Link, useNavigate } from 'react-router-dom'
import { Check, Clock, FileSearch, FlaskConical, ListFilter, MapPin, Siren, Sparkles, Video } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { incidentLabel, isIncident } from '@/features/assistant/lib/incidents'
import { DEMO_EVENTS } from '@/features/dashboard/data/demo-data'
import { EVENT_META, SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import { dashboardActions, useDashboard } from '@/features/dashboard/store'
import { EvidenceThumbnail } from '@/features/investigations/components/evidence-thumbnail'
import { StatusBadge } from '@/features/investigations/components/badges'
import { investigationActions } from '@/features/investigations/store'
import type { Investigation } from '@/features/investigations/types'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { evidenceForEvent, nearbyEntries } from '../lib/history'
import { formatFullDate, KIND_LABELS } from '../lib/presentation'
import type { EventLink, HistoryEntry } from '../types'
import { SourceBadge } from './source-badge'

const ROLE_TEXT: Record<EventLink['role'], string> = {
  primary: 'Opened from this event',
  observation: 'Appears in the case timeline',
  related: 'Related event',
}

interface EventDetailDialogProps {
  eventId: string | null
  entries: HistoryEntry[]
  investigations: Investigation[]
  links: Map<string, EventLink[]>
  onClose: () => void
  onSelect: (eventId: string) => void
  onFilterCamera: (cameraId: string) => void
}

function Row({ icon: Icon, label, children }: { icon?: typeof Clock; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-3 py-2">
      <dt className="flex items-center gap-1.5 text-muted-foreground">{Icon && <Icon className="size-3.5" />} {label}</dt>
      <dd className="text-right text-xs">{children}</dd>
    </div>
  )
}

/** Full detail of one event: evidence, camera, source and the investigations that reference it. */
export function EventDetailDialog({ eventId, entries, investigations, links, onClose, onSelect, onFilterCamera }: EventDetailDialogProps) {
  const navigate = useNavigate()
  const liveEvents = useDashboard((s) => s.events)
  const entry = eventId ? entries.find((e) => e.event.id === eventId) : undefined

  return (
    <Dialog open={eventId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl" aria-describedby={undefined}>
        {!entry ? (
          <DialogHeader>
            <DialogTitle>Event not found</DialogTitle>
            <DialogDescription>{eventId ? `${incidentLabel(eventId)} is not in the event history. It may have left the live feed.` : ''}</DialogDescription>
          </DialogHeader>
        ) : (
          <Detail
            entry={entry}
            entries={entries}
            investigations={investigations}
            eventLinks={links.get(entry.event.id) ?? []}
            inLiveStore={liveEvents.some((e) => e.id === entry.event.id)}
            canStartCase={isIncident(entry.event) && (liveEvents.some((e) => e.id === entry.event.id) || DEMO_EVENTS.some((e) => e.id === entry.event.id))}
            onSelect={onSelect}
            onFilterCamera={onFilterCamera}
            onStart={() => {
              const id = investigationActions.ensureForEvent(entry.event)
              if (id) navigate(`/investigations/${id}`)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface DetailProps {
  entry: HistoryEntry
  entries: HistoryEntry[]
  investigations: Investigation[]
  eventLinks: EventLink[]
  inLiveStore: boolean
  canStartCase: boolean
  onSelect: (eventId: string) => void
  onFilterCamera: (cameraId: string) => void
  onStart: () => void
}

function Detail({ entry, entries, investigations, eventLinks, inLiveStore, canStartCase, onSelect, onFilterCamera, onStart }: DetailProps) {
  const { event, camera, zone, source } = entry
  const meta = EVENT_META[event.type]
  const severity = SEVERITY_META[event.severity]
  const evidence = evidenceForEvent(event.id, investigations)
  const nearby = nearbyEntries(entries, entry)
  const primaryCase = investigations.find((i) => i.id === eventLinks[0]?.investigationId)
  const date = new Date(event.timestamp)

  return (
    <>
      <DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">{incidentLabel(event.id)}</span>
          <span className={cn('inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium', severity.chip)}>
            <span className={cn('size-1.5 rounded-full', severity.dot)} aria-hidden /> {severity.label}
          </span>
          <Badge variant="muted"><meta.icon /> {meta.label}</Badge>
          <SourceBadge source={source} />
        </div>
        <DialogTitle className="mt-1">{event.title}</DialogTitle>
        <DialogDescription>{event.description ?? 'No description recorded.'}</DialogDescription>
      </DialogHeader>

      {source.origin === 'simulated' && (
        <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-amber-300">
          <FlaskConical className="mt-0.5 size-3.5 shrink-0" />
          <span>Simulated event. {source.detail} Any evidence frame below is a labelled placeholder, not footage.</span>
        </p>
      )}

      <dl className="divide-y divide-border rounded-lg border border-border text-sm">
        <Row icon={Clock} label="When">
          <time dateTime={date.toISOString()} className="font-mono">{formatFullDate(event.timestamp)} · {formatTime(event.timestamp)}</time>
        </Row>
        <Row icon={Video} label="Camera">
          {camera ? (
            <Link to={`/cameras/${camera.id}`} className="hover:text-primary hover:underline">
              <span className="font-mono">{camera.id}</span> · {camera.name}
            </Link>
          ) : (
            <span className="text-muted-foreground">No camera (site-wide event)</span>
          )}
        </Row>
        {camera && <Row icon={MapPin} label="Location">{camera.location}{zone ? ` · ${ZONE_LABELS[zone]}` : ''}</Row>}
        <Row label="Status">
          {event.type !== 'alert' ? (
            'Logged'
          ) : event.acknowledged ? (
            <span className="flex items-center gap-1 text-success"><Check className="size-3.5" /> {event.resolved ? 'Resolved' : 'Acknowledged'}</span>
          ) : (
            <span className="text-warning">Awaiting review</span>
          )}
        </Row>
        <Row label="Source">{KIND_LABELS[source.kind]}</Row>
      </dl>

      <section aria-label="Evidence" className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Evidence</h3>
        {evidence.length ? (
          evidence.map((group) => (
            <div key={group.investigationId} className="flex flex-col gap-2">
              <div className="grid gap-3 sm:grid-cols-2">
                {group.items.map((item) => (
                  <figure key={item.id} className="flex flex-col gap-1.5">
                    <EvidenceThumbnail evidence={item} large />
                    <figcaption className="text-[11px] text-muted-foreground">
                      <span className="font-mono text-foreground">{item.id}</span> · {item.description}
                    </figcaption>
                  </figure>
                ))}
              </div>
              {group.totalInCase > group.items.length && (
                <p className="text-xs text-muted-foreground">
                  {group.totalInCase - group.items.length} more evidence item{group.totalInCase - group.items.length === 1 ? '' : 's'} in{' '}
                  <Link to={`/investigations/${group.investigationId}`} className="font-mono text-primary hover:underline">{group.investigationId}</Link>.
                </p>
              )}
            </div>
          ))
        ) : (
          <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
            No evidence has been attached to this event.{camera ? ' Open the camera to review its feed around this time.' : ''}
          </p>
        )}
      </section>

      <section aria-label="Investigation" className="rounded-lg border border-border p-3">
        <h3 className="flex items-center gap-1.5 text-sm font-medium"><FileSearch className="size-4 text-primary" /> Investigation</h3>
        {eventLinks.length ? (
          <ul className="mt-2 flex flex-col gap-2">
            {eventLinks.map((link) => {
              const inv = investigations.find((i) => i.id === link.investigationId)
              return (
                <li key={link.investigationId} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{link.investigationId}</span>
                      {inv && <StatusBadge status={inv.status} />}
                    </p>
                    <p className="mt-1 text-foreground">{link.title}</p>
                    <p className="text-muted-foreground">{ROLE_TEXT[link.role]}{link.note ? `: ${link.note}` : ''}</p>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/investigations/${link.investigationId}`}>Open investigation</Link>
                  </Button>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              {canStartCase ? 'No investigation has been opened for this event yet.' : 'No investigation is linked to this event.'}
            </p>
            {canStartCase && (
              <Button size="sm" variant="outline" onClick={onStart}>Start investigation</Button>
            )}
          </div>
        )}
        {primaryCase?.anomaly && (
          <p className="mt-3 flex items-start gap-1.5 rounded-md border border-primary/20 bg-primary-subtle/60 p-2 text-xs text-muted-foreground">
            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-accent-foreground" />
            <span><span className="font-medium text-accent-foreground">Related AI anomaly (simulated) · {Math.round(primaryCase.anomaly.confidence * 100)}%.</span> {primaryCase.anomaly.title}: {primaryCase.anomaly.detail}</span>
          </p>
        )}
      </section>

      {nearby.length > 0 && (
        <section aria-label="Nearby events" className="flex flex-col gap-1.5">
          <h3 className="text-sm font-medium">Nearby on {camera?.id}</h3>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {nearby.map((n) => {
              const delta = Math.round((n.event.timestamp - event.timestamp) / 60_000)
              return (
                <li key={n.event.id}>
                  <button type="button" onClick={() => onSelect(n.event.id)} className="flex w-full items-center gap-3 px-3 py-2 text-left text-xs transition-colors hover:bg-surface-raised focus-visible:bg-surface-raised focus-visible:outline-none">
                    <span className="w-14 shrink-0 font-mono text-muted-foreground">{delta === 0 ? 'same time' : `${Math.abs(delta)}m ${delta < 0 ? 'before' : 'after'}`}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{n.event.title}</span>
                    <SourceBadge source={n.source} className="px-1.5 py-0" />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        {event.type === 'alert' && !event.acknowledged && inLiveStore && (
          <Button variant="outline" size="sm" onClick={() => dashboardActions.acknowledge(event.id)}>
            <Check /> Acknowledge
          </Button>
        )}
        {event.type === 'alert' && (
          <Button asChild variant="outline" size="sm">
            <Link to={`/alerts?alert=${event.id}`}><Siren /> Manage alert</Link>
          </Button>
        )}
        {camera && (
          <Button variant="outline" size="sm" onClick={() => onFilterCamera(camera.id)}>
            <ListFilter /> All {camera.id} events
          </Button>
        )}
        {camera && (
          <Button asChild size="sm">
            <Link to={`/cameras/${camera.id}`}><Video /> Open {camera.id} live view</Link>
          </Button>
        )}
      </div>
    </>
  )
}
