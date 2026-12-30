import { Link } from 'react-router-dom'
import { Bot, CircleAlert, History, Link2, ShieldAlert, StickyNote, UserCheck, Video } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { incidentLabel } from '@/features/assistant/lib/incidents'
import { STATUS_META as CAMERA_STATUS } from '@/features/dashboard/lib/presentation'
import { formatDate, formatShortTime, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { investigationActions } from '../store'
import type { Investigation } from '../types'
import { OPERATOR, OUTCOME_LABELS } from '../lib/presentation'
import { ConfidenceBar, ReviewBadge } from './badges'

export function Panel({ title, icon: Icon, children, className, aside }: { title: string; icon: typeof Bot; children: ReactNode; className?: string; aside?: ReactNode }) {
  return (
    <section aria-label={title} className={cn('min-w-0 rounded-xl border border-border bg-card p-4', className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon className="size-4 text-primary" /> {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

export function AiSummaryPanel({ investigation: inv }: { investigation: Investigation }) {
  return (
    <Panel title="AI investigation summary" icon={Bot} aside={<Badge variant="warning">Simulated</Badge>}>
      <p className="mb-3 text-xs text-muted-foreground">Placeholder text for the demo. No AI model is connected and nothing here was derived from real footage.</p>
      <p className="text-sm font-medium">{inv.ai.headline}</p>
      <div className="mt-2 space-y-2 text-sm text-foreground/90">
        {inv.ai.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      {inv.anomaly && (
        <p className="mt-3 rounded-lg border border-primary/20 bg-primary-subtle/60 p-2.5 text-xs">
          <span className="font-medium text-accent-foreground">Related AI anomaly (simulated), {Math.round(inv.anomaly.confidence * 100)}%:</span>{' '}
          <span className="text-muted-foreground">{inv.anomaly.title}. {inv.anomaly.detail}</span>
        </p>
      )}
      {inv.track && (
        <p className="mt-2 text-xs text-muted-foreground">
          Uses appearance track <Link className="font-mono text-primary hover:underline" to={`/search/match/${inv.track.id}`}>{inv.track.id}</Link> from Person Search. It is an anonymous clothing-based track and not a known person.
        </p>
      )}
      <h3 className="mt-4 text-xs font-semibold">Suggested next steps for an operator</h3>
      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
        {inv.ai.nextSteps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </Panel>
  )
}

export function ConfidencePanel({ investigation: inv }: { investigation: Investigation }) {
  return (
    <Panel title="Confidence and uncertainty" icon={CircleAlert}>
      <ConfidenceBar value={inv.ai.confidence} />
      <p className="mt-2 text-xs text-muted-foreground">{inv.ai.confidenceNote}</p>
      <h3 className="mt-3 text-xs font-semibold">What is uncertain</h3>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-foreground/90">
        {inv.ai.uncertainties.map((u) => (
          <li key={u}>{u}</li>
        ))}
      </ul>
      <p role="note" className="mt-3 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-2.5 py-2 text-[11px]">
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-warning" />
        <span>Scores are simulated. This case does not establish that a crime occurred or who anyone is. A trained operator must verify on the original footage.</span>
      </p>
    </Panel>
  )
}

export function RelatedCamerasPanel({ investigation: inv }: { investigation: Investigation }) {
  return (
    <Panel title={`Related cameras (${inv.cameras.length})`} icon={Video}>
      <ul className="divide-y divide-border">
        {inv.cameras.map((c) => (
          <li key={c.id} className="flex items-center gap-2 py-1.5 first:pt-0 last:pb-0">
            <span className={cn('size-2 shrink-0 rounded-full', CAMERA_STATUS[c.status].dot)} aria-hidden />
            <div className="min-w-0 flex-1">
              <Link to={`/cameras/${c.id}`} className="text-sm font-medium hover:text-primary">{c.name}</Link>
              <p className="font-mono text-[11px] text-muted-foreground">{c.id} · {CAMERA_STATUS[c.status].label}</p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export function RelatedEventsPanel({ investigation: inv }: { investigation: Investigation }) {
  const rows = [
    ...(inv.primaryEvent ? [{ event: inv.primaryEvent, relation: 'Source alert for this investigation' }] : []),
    ...inv.relatedEvents,
  ]
  return (
    <Panel title="Related events" icon={Link2}>
      {rows.length === 0 ? (
        <p className="text-xs text-muted-foreground">The source alert is no longer in the live feed.</p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map(({ event, relation }) => (
            <li key={event.id} className="text-xs">
              <p className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{incidentLabel(event.id)}</span>
                <span className="font-medium text-foreground">{event.title}</span>
              </p>
              <p className="mt-0.5 text-muted-foreground">{event.cameraId} · {formatShortTime(event.timestamp)} · {relation}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

export function HumanReviewPanel({ investigation: inv, onRequest, onComplete }: { investigation: Investigation; onRequest: () => void; onComplete: () => void }) {
  const r = inv.review
  return (
    <Panel title="Human review" icon={UserCheck} aside={<ReviewBadge state={r.state} />}>
      <dl className="grid grid-cols-[96px_1fr] gap-x-3 gap-y-1.5 text-xs">
        <dt className="text-muted-foreground">Reviewer</dt>
        <dd>{r.state === 'not-requested' ? 'None assigned' : 'Unassigned (demo)'}</dd>
        {r.requestedAt && (
          <>
            <dt className="text-muted-foreground">Requested</dt>
            <dd>{formatDate(r.requestedAt)} {formatShortTime(r.requestedAt)} by {r.requestedBy}</dd>
          </>
        )}
        {r.reason && (
          <>
            <dt className="text-muted-foreground">Reason</dt>
            <dd>{r.reason}</dd>
          </>
        )}
        {r.outcome && (
          <>
            <dt className="text-muted-foreground">Outcome</dt>
            <dd>{OUTCOME_LABELS[r.outcome]}{r.comment ? `: ${r.comment}` : ''}</dd>
          </>
        )}
      </dl>
      {r.state === 'not-requested' && <p className="mt-2 text-xs text-muted-foreground">AI output is advisory. Mark this case for a person to check it against the footage.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {r.state === 'not-requested' && <Button size="sm" variant="outline" onClick={onRequest}><UserCheck /> Mark for human review</Button>}
        {r.state === 'pending' && <Button size="sm" onClick={onComplete}>Record review outcome</Button>}
      </div>
    </Panel>
  )
}

export function NotesPanel({ investigation: inv }: { investigation: Investigation }) {
  const [text, setText] = useState('')
  const submit = () => {
    if (!text.trim()) return
    investigationActions.addNote(inv.id, text)
    setText('')
  }
  return (
    <Panel title={`Investigation notes (${inv.notes.length})`} icon={StickyNote}>
      <label htmlFor="inv-note" className="sr-only">Add an investigation note</label>
      <textarea
        id="inv-note"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && submit()}
        rows={3}
        maxLength={1000}
        placeholder="Add a factual note, e.g. what you checked and what you found…"
        className="w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
      />
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-[11px] text-muted-foreground">Notes are kept for this session only. Ctrl/⌘ + Enter to save.</span>
        <Button size="sm" onClick={submit} disabled={!text.trim()}>Save note</Button>
      </div>
      {inv.notes.length > 0 && (
        <ul className="mt-3 space-y-2 border-t border-border pt-3">
          {[...inv.notes].reverse().map((n) => (
            <li key={n.id} className="rounded-lg bg-muted/50 p-2.5 text-xs" data-testid="note">
              <p className="whitespace-pre-wrap text-foreground/90">{n.text}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{n.author} · {formatDate(n.createdAt)} {formatTime(n.createdAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

export function ActivityLogPanel({ investigation: inv }: { investigation: Investigation }) {
  return (
    <Panel title="Activity log" icon={History}>
      <ol className="space-y-2 text-xs">
        {[...inv.activity].reverse().map((a) => (
          <li key={a.id} className="flex gap-2">
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{formatShortTime(a.at)}</span>
            <span>{a.text}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[10.5px] text-muted-foreground">Actions are recorded as {OPERATOR}. No sign-in exists in this demo.</p>
    </Panel>
  )
}
