import { Link } from 'react-router-dom'
import { Check, FlaskConical, History, Pencil, RotateCcw, ShieldAlert, Video, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { EVENT_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { HistoryEntry } from '@/features/event-history/types'
import { formatDate, formatTime } from '@/lib/format'

import { PATTERN_KIND_LABEL } from '../lib/labels'
import { CONFIDENCE_RULE } from '../lib/patterns'
import type { Pattern, ReviewAction, ReviewRecord } from '../types'
import { ConfidenceMeter, ReviewStatusBadge, SecurityBadge, SimulatedBadge, UncertaintyBadge } from './shared'

const stamp = (ts: number) => `${formatDate(ts)} ${formatTime(ts)}`

interface PatternPanelProps {
  pattern: Pattern
  review: ReviewRecord | undefined
  entries: HistoryEntry[]
  onAction: (action: ReviewAction) => void
  onClose?: () => void
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">{title}</h3>
      {children}
    </section>
  )
}

/** Everything known about one proposed pattern, and the operator's controls. */
export function PatternPanel({ pattern: p, review, entries, onAction, onClose }: PatternPanelProps) {
  const status = review?.status ?? 'proposed'
  const byId = new Map(entries.map((e) => [e.event.id, e]))
  const evidence = p.evidenceEventIds.map((id) => byId.get(id)).filter((e): e is HistoryEntry => Boolean(e))
  const shown = evidence.slice().reverse().slice(0, 8)
  const relevant = p.securityRelevance.relevant

  return (
    <article className="flex flex-col gap-5" data-testid="pattern-panel" data-status={status} aria-label={`Pattern ${p.title}`}>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <ReviewStatusBadge status={status} />
          <SimulatedBadge />
          {relevant && <SecurityBadge reasons={p.securityRelevance.reasons} />}
          <span className="text-[11px] text-muted-foreground">{PATTERN_KIND_LABEL[p.kind]}</span>
          {onClose && <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label="Close pattern details" onClick={onClose}><X /></Button>}
        </div>
        <h2 className="text-lg font-semibold tracking-tight">{review?.correction?.title ?? p.title}</h2>
        <p className="text-sm text-muted-foreground">{review?.correction?.statement ?? p.statement}</p>
        {review?.correction && (
          <p className="rounded-md border border-dashed border-border px-3 py-2 text-xs text-muted-foreground" data-testid="original-proposal">
            <b className="font-medium text-foreground">Original proposal (kept on record):</b> {p.title}. {p.statement}
          </p>
        )}
      </header>

      <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-amber-300">
        <FlaskConical className="mt-0.5 size-3.5 shrink-0" />
        <span>Simulated. {p.kind === 'seeded-insight' ? 'A seeded insight shipped with the demo.' : 'Counted from simulated events by a fixed rule.'} This is not machine learning, and nothing here was seen by a camera.</span>
      </p>

      <Section title="Confidence and uncertainty">
        <dl className="divide-y divide-border rounded-lg border border-border text-sm">
          <div className="flex items-center justify-between gap-4 px-3 py-2"><dt className="text-muted-foreground">Confidence</dt><dd><ConfidenceMeter value={p.confidence} basis={p.confidenceBasis} /></dd></div>
          <div className="flex items-center justify-between gap-4 px-3 py-2"><dt className="text-muted-foreground">Uncertainty</dt><dd><UncertaintyBadge uncertainty={p.uncertainty} /></dd></div>
          <div className="flex items-start justify-between gap-4 px-3 py-2"><dt className="text-muted-foreground">Evidence source</dt><dd className="text-right text-xs"><span className="font-medium">{p.evidenceSource.label}</span><br /><span className="text-muted-foreground">{p.evidenceSource.detail}</span></dd></div>
          <div className="flex items-center justify-between gap-4 px-3 py-2"><dt className="text-muted-foreground">Last observed</dt><dd className="font-mono text-xs" data-testid="last-observed">{p.lastObserved !== undefined ? stamp(p.lastObserved) : 'never'}</dd></div>
          <div className="flex items-center justify-between gap-4 px-3 py-2"><dt className="text-muted-foreground">First observed</dt><dd className="font-mono text-xs">{p.firstObserved !== undefined ? stamp(p.firstObserved) : 'never'}</dd></div>
          <div className="flex items-center justify-between gap-4 px-3 py-2"><dt className="text-muted-foreground">Observations</dt><dd className="font-mono text-xs">{p.observations}</dd></div>
        </dl>
        <ul className="list-disc pl-5 text-xs text-muted-foreground" aria-label="Why this may be wrong" data-testid="uncertainty-reasons">
          {p.uncertainty.reasons.map((r) => <li key={r}>{r}</li>)}
        </ul>
        <p className="text-[11px] text-muted-foreground">{p.confidenceBasis === 'heuristic' ? CONFIDENCE_RULE : 'Seeded confidence: a value shipped with the demo. It is shown as given and is not recomputed.'}</p>
      </Section>

      <Section title="Where and when">
        <dl className="divide-y divide-border rounded-lg border border-border text-sm">
          <div className="flex items-center justify-between gap-4 px-3 py-2"><dt className="text-muted-foreground">Camera</dt><dd className="text-xs"><Link to={`/cameras/${p.cameraId}`} className="font-mono hover:text-primary hover:underline">{p.cameraId}</Link></dd></div>
          <div className="flex items-center justify-between gap-4 px-3 py-2"><dt className="text-muted-foreground">Zone</dt><dd className="text-xs">{ZONE_LABELS[p.zone]}</dd></div>
          <div className="flex items-center justify-between gap-4 px-3 py-2"><dt className="text-muted-foreground">Event type</dt><dd className="text-xs">{EVENT_META[p.eventType].label}</dd></div>
          <div className="flex items-center justify-between gap-4 px-3 py-2"><dt className="text-muted-foreground">Time band</dt><dd className="font-mono text-xs">{p.timeBand}</dd></div>
        </dl>
        <p className="text-xs text-muted-foreground"><b className="font-medium text-foreground">How it was proposed.</b> {p.rule}</p>
      </Section>

      <Section title="Evidence: existing events">
        <ul className="divide-y divide-border rounded-lg border border-border" data-testid="evidence-list">
          {shown.map((e) => (
            <li key={e.event.id}>
              <Link to={`/events?event=${e.event.id}`} className="flex items-center gap-3 px-3 py-2 text-xs hover:bg-surface-raised focus-visible:bg-surface-raised focus-visible:outline-none">
                <span className="w-28 shrink-0 font-mono text-[11px] text-muted-foreground">{stamp(e.event.timestamp)}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{e.event.title}</span>
                <span className="font-mono text-[11px] text-muted-foreground">{e.event.id}</span>
              </Link>
            </li>
          ))}
        </ul>
        {evidence.length > shown.length && <p className="text-[11px] text-muted-foreground">Showing the latest {shown.length} of {evidence.length} events. Each is an existing record; none was copied.</p>}
        {p.investigationId && <p className="text-xs">Linked investigation: <Link to={`/investigations/${p.investigationId}`} className="font-mono text-primary hover:underline">{p.investigationId}</Link></p>}
      </Section>

      <Section title="Operator review">
        {relevant ? (
          <p className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-red-200" data-testid="security-note">
            <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
            <span><b className="font-semibold">Security-relevant:</b> {p.securityRelevance.reasons.join('; ')}. Any decision here needs your explicit authorisation. It still only records memory and never changes alert rules, permissions or policy.</span>
          </p>
        ) : (
          <p className="text-xs text-muted-foreground" data-testid="security-note">Not security-relevant. A decision here only records memory and never changes alert rules, permissions or policy.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={status === 'approved'} onClick={() => onAction('approve')}><Check /> Approve</Button>
          <Button size="sm" variant="outline" disabled={status === 'rejected'} onClick={() => onAction('reject')}><X /> Reject</Button>
          <Button size="sm" variant="outline" onClick={() => onAction('correct')}><Pencil /> {status === 'corrected' ? 'Edit correction' : 'Correct'}</Button>
          {status !== 'proposed' && <Button size="sm" variant="ghost" onClick={() => onAction('reset')}><RotateCcw /> Return to proposed</Button>}
        </div>
        {review && (
          <p className="rounded-lg border border-border px-3 py-2 text-xs" data-testid="decision-record">
            <b className="font-medium">{status[0].toUpperCase() + status.slice(1)}</b> at {stamp(review.decidedAt)}.
            {review.note && <> Note: {review.note}</>}
            {review.authorised && <span className="mt-1 block text-muted-foreground">Explicitly authorised. Reason: {review.authorisationReason}</span>}
          </p>
        )}
        <p className="text-[11px] text-muted-foreground">Decisions are kept for this browser session only.</p>
      </Section>

      <footer className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
        <Button asChild size="sm" variant="outline"><Link to={`/events?camera=${p.cameraId}`}><History /> Event History</Link></Button>
        <Button asChild size="sm"><Link to={`/cameras/${p.cameraId}`}><Video /> Open {p.cameraId}</Link></Button>
      </footer>
    </article>
  )
}
