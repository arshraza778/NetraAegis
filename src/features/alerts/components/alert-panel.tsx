import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, CheckCheck, FileSearch, FlaskConical, History, MapPin, RotateCcw, Send, Sparkles, Video, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { incidentLabel } from '@/features/assistant/lib/incidents'
import { getAlertStatus } from '@/features/dashboard/lib/alert-status'
import { SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import { SourceBadge } from '@/features/event-history/components/source-badge'
import { evidenceForEvent } from '@/features/event-history/lib/history'
import { KIND_LABELS } from '@/features/event-history/lib/presentation'
import type { EventLink, HistoryEntry } from '@/features/event-history/types'
import { StatusBadge } from '@/features/investigations/components/badges'
import { EvidenceThumbnail } from '@/features/investigations/components/evidence-thumbnail'
import { investigationActions } from '@/features/investigations/store'
import type { Investigation } from '@/features/investigations/types'
import { formatDate, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { relatedEvents } from '../lib/alerts'
import { TEXTAREA_CLASS } from '../lib/presentation'
import { alertActions, useAlertNotes } from '../store'
import { AlertStatusBadge } from './alert-status-badge'
import { ResolveDialog } from './resolve-dialog'

const stamp = (ts: number) => `${formatDate(ts)} · ${formatTime(ts)}`

interface AlertPanelProps {
  entry: HistoryEntry
  entries: HistoryEntry[]
  investigations: Investigation[]
  links: Map<string, EventLink[]>
  /** Shown as a close button when the panel is not docked */
  onClose?: () => void
}

function Section({ title, icon: Icon, children }: { title: string; icon?: typeof Check; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h3 className="flex items-center gap-1.5 text-sm font-medium">{Icon && <Icon className="size-4 text-primary" />} {title}</h3>
      {children}
    </section>
  )
}

/** Everything about one alert, with the actions that change it. */
export function AlertPanel({ entry, entries, investigations, links, onClose }: AlertPanelProps) {
  const navigate = useNavigate()
  const { event, camera, zone, source } = entry
  const status = getAlertStatus(event)
  const severity = SEVERITY_META[event.severity]
  const link = links.get(event.id)?.[0]
  const investigation = investigations.find((i) => i.id === link?.investigationId)
  const evidence = evidenceForEvent(event.id, investigations)
  const related = relatedEvents(entry, entries, investigation)
  const notes = useAlertNotes(event.id) ?? []
  const [draft, setDraft] = useState('')
  const [resolving, setResolving] = useState(false)

  const submitNote = () => {
    if (!draft.trim()) return
    alertActions.addNote(event.id, draft)
    setDraft('')
  }

  return (
    <article className="flex flex-col gap-5" aria-label={`Alert ${incidentLabel(event.id)}`} data-testid="alert-panel" data-status={status}>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">{incidentLabel(event.id)}</span>
          <span className={cn('inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium', severity.chip)}>
            <span className={cn('size-1.5 rounded-full', severity.dot)} aria-hidden /> {severity.label}
          </span>
          <AlertStatusBadge status={status} />
          <SourceBadge source={source} />
          {onClose && (
            <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label="Close alert details" onClick={onClose}>
              <X />
            </Button>
          )}
        </div>
        <h2 className="text-lg font-semibold tracking-tight">{event.title}</h2>
        <p className="text-sm text-muted-foreground">{event.description ?? 'No description recorded.'}</p>
      </header>

      {source.origin === 'simulated' && (
        <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-amber-300">
          <FlaskConical className="mt-0.5 size-3.5 shrink-0" />
          <span>Simulated alert. {source.detail} It is not a real security incident, and any evidence below is a labelled placeholder, not footage.</span>
        </p>
      )}

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          {status === 'active' && (
            <Button size="sm" variant="outline" onClick={() => alertActions.acknowledge(event.id)}>
              <Check /> Acknowledge
            </Button>
          )}
          {status !== 'resolved' && (
            <Button size="sm" onClick={() => setResolving(true)}>
              <CheckCheck /> Resolve
            </Button>
          )}
          {status === 'resolved' && (
            <Button size="sm" variant="outline" onClick={() => alertActions.reopen(event.id)}>
              <RotateCcw /> Reopen
            </Button>
          )}
        </div>
        {link && (
          <p className="text-[11px] text-muted-foreground">
            Linked to <span className="font-mono">{link.investigationId}</span>: acknowledging, resolving or reopening here updates the investigation too, and the other way round.
          </p>
        )}
      </div>

      <dl className="divide-y divide-border rounded-lg border border-border text-sm">
        <div className="flex items-center justify-between gap-4 px-3 py-2">
          <dt className="flex items-center gap-1.5 text-muted-foreground"><Video className="size-3.5" /> Camera</dt>
          <dd className="text-right text-xs">
            {camera ? <Link to={`/cameras/${camera.id}`} className="hover:text-primary hover:underline"><span className="font-mono">{camera.id}</span> · {camera.name}</Link> : 'No camera'}
          </dd>
        </div>
        {camera && (
          <div className="flex items-center justify-between gap-4 px-3 py-2">
            <dt className="flex items-center gap-1.5 text-muted-foreground"><MapPin className="size-3.5" /> Location</dt>
            <dd className="text-right text-xs">{camera.location}{zone ? ` · ${ZONE_LABELS[zone]}` : ''}</dd>
          </div>
        )}
        <div className="flex items-center justify-between gap-4 px-3 py-2">
          <dt className="text-muted-foreground">Raised</dt>
          <dd className="font-mono text-xs">{stamp(event.timestamp)}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 px-3 py-2">
          <dt className="text-muted-foreground">Acknowledged</dt>
          <dd className="font-mono text-xs">{event.acknowledged ? (event.acknowledgedAt ? stamp(event.acknowledgedAt) : <span className="font-sans text-muted-foreground">Yes, time not recorded</span>) : <span className="font-sans text-warning">Not yet</span>}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 px-3 py-2">
          <dt className="text-muted-foreground">Resolved</dt>
          <dd className="font-mono text-xs">{event.resolved ? (event.resolvedAt ? stamp(event.resolvedAt) : 'Yes') : <span className="font-sans text-muted-foreground">No</span>}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 px-3 py-2">
          <dt className="text-muted-foreground">Source</dt>
          <dd className="text-xs">{KIND_LABELS[source.kind]}</dd>
        </div>
      </dl>

      <Section title="Evidence">
        {evidence.length ? (
          evidence.map((group) => (
            <div key={group.investigationId} className="flex flex-col gap-2">
              <div className="grid gap-3 @min-[420px]:grid-cols-2">
                {group.items.map((item) => (
                  <figure key={item.id} className="flex flex-col gap-1.5">
                    <EvidenceThumbnail evidence={item} large />
                    <figcaption className="text-[11px] text-muted-foreground"><span className="font-mono text-foreground">{item.id}</span> · {item.description}</figcaption>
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
            No evidence has been attached to this alert.{camera ? ' Open the camera to review its feed around this time.' : ''}
          </p>
        )}
      </Section>

      <Section title="Related events" icon={History}>
        {related.length ? (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {related.map(({ entry: r, note }) => (
              <li key={r.event.id}>
                <Link to={`/events?event=${r.event.id}`} className="flex flex-col gap-0.5 px-3 py-2 text-xs transition-colors hover:bg-surface-raised focus-visible:bg-surface-raised focus-visible:outline-none">
                  <span className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate font-medium">{r.event.title}</span>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{formatTime(r.event.timestamp)}</span>
                  </span>
                  <span className="text-muted-foreground">{r.camera ? `${r.camera.id} · ` : ''}{note}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">No related events were recorded around this alert.</p>
        )}
      </Section>

      <Section title="Investigation" icon={FileSearch}>
        <div className="rounded-lg border border-border p-3">
          {investigation ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{investigation.id}</span>
                  <StatusBadge status={investigation.status} />
                </p>
                <p className="mt-1 text-foreground">{investigation.title}</p>
                <p className="text-muted-foreground">{investigation.cameras.length} cameras · {investigation.evidence.length} simulated evidence items</p>
              </div>
              <Button asChild size="sm" variant="outline"><Link to={`/investigations/${investigation.id}`}>Open investigation</Link></Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">No investigation has been opened for this alert.</p>
              <Button size="sm" variant="outline" onClick={() => { const id = investigationActions.ensureForEvent(event); if (id) navigate(`/investigations/${id}`) }}>
                Start investigation
              </Button>
            </div>
          )}
          {investigation?.anomaly && (
            <p className="mt-3 flex items-start gap-1.5 rounded-md border border-primary/20 bg-primary-subtle/60 p-2 text-xs text-muted-foreground">
              <Sparkles className="mt-0.5 size-3.5 shrink-0 text-accent-foreground" />
              <span><span className="font-medium text-accent-foreground">Related AI anomaly (simulated) · {Math.round(investigation.anomaly.confidence * 100)}%.</span> {investigation.anomaly.title}: {investigation.anomaly.detail}</span>
            </p>
          )}
        </div>
      </Section>

      <Section title="Internal notes">
        <p className="text-[11px] text-muted-foreground">Notes are for your team only and are kept in this browser session.</p>
        {notes.length > 0 && (
          <ul className="flex flex-col gap-2" aria-label="Notes">
            {notes.map((n) => (
              <li key={n.id} data-testid="alert-note" className="rounded-lg border border-border bg-background px-3 py-2 text-xs">
                <p className="whitespace-pre-wrap">{n.text}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{n.author} · {stamp(n.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
        {investigation && investigation.notes.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-[11px] text-muted-foreground">From investigation <span className="font-mono">{investigation.id}</span> (read-only here):</p>
            <ul className="flex flex-col gap-2">
              {investigation.notes.map((n) => (
                <li key={n.id} className="rounded-lg border border-dashed border-border px-3 py-2 text-xs">
                  <p className="whitespace-pre-wrap">{n.text}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{n.author} · {stamp(n.createdAt)}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
        <label className="sr-only" htmlFor={`note-${event.id}`}>Add an internal note</label>
        <textarea
          id={`note-${event.id}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && submitNote()}
          placeholder="Add an internal note…"
          className={TEXTAREA_CLASS}
        />
        <div className="flex justify-end">
          <Button size="sm" variant="outline" disabled={!draft.trim()} onClick={submitNote}><Send /> Add note</Button>
        </div>
      </Section>

      <footer className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
        <Button asChild size="sm" variant="outline"><Link to={`/events?event=${event.id}`}><History /> View in Event History</Link></Button>
        {camera && <Button asChild size="sm"><Link to={`/cameras/${camera.id}`}><Video /> Open {camera.id} live view</Link></Button>}
      </footer>

      <ResolveDialog
        key={event.id}
        open={resolving}
        title={event.title}
        investigationId={investigation && investigation.status !== 'resolved' ? investigation.id : undefined}
        onClose={() => setResolving(false)}
        onConfirm={(note) => alertActions.resolve(event.id, note)}
      />
    </article>
  )
}
