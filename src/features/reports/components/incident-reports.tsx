import { ChevronDown, Download, FileSearch, FlaskConical, History, Siren, Sparkles, Video } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import { SourceBadge } from '@/features/event-history/components/source-badge'
import { EvidenceThumbnail } from '@/features/investigations/components/evidence-thumbnail'
import type { Investigation } from '@/features/investigations/types'
import { formatDate, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { INCIDENT_STATUS_LABEL } from '../lib/report'
import type { IncidentReport, IncidentStatus } from '../types'

const STATUS_VARIANT: Record<IncidentStatus, 'warning' | 'subtle' | 'success'> = { open: 'warning', 'in-progress': 'subtle', resolved: 'success' }
const KIND_LABEL = { event: 'Event', lifecycle: 'Alert', case: 'Investigation', activity: 'Case activity' } as const

export function IncidentStatusBadge({ status }: { status: IncidentStatus }) {
  return <Badge variant={STATUS_VARIANT[status]} data-status={status}>{INCIDENT_STATUS_LABEL[status]}</Badge>
}

interface IncidentReportsProps {
  incidents: IncidentReport[]
  investigations: Investigation[]
  openId: string | null
  onToggle: (id: string | null) => void
  onExport: (id: string) => void
  busy: boolean
}

export function IncidentReports({ incidents, investigations, openId, onToggle, onExport, busy }: IncidentReportsProps) {
  if (!incidents.length) {
    return (
      <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground" data-testid="no-incidents">
        No incidents match this period and these filters.
      </p>
    )
  }
  return (
    <ul className="flex flex-col gap-2" aria-label="Incident summary reports">
      {incidents.map((incident) => {
        const open = openId === incident.id
        const { entry } = incident
        const evidenceItems = investigations.find((i) => i.id === incident.investigation?.id)?.evidence ?? []
        return (
          <li key={incident.id} data-testid="incident" data-status={incident.status} className={cn('rounded-xl border border-border bg-card', open && 'border-primary/40')}>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={`incident-${incident.id}`}
              onClick={() => onToggle(open ? null : incident.id)}
              className="flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
            >
              <span className={cn('w-1 self-stretch rounded-full', SEVERITY_META[incident.severity].dot)} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{incident.label}</span>
                  <span className="text-sm font-medium">{incident.title}</span>
                  <span className={cn('rounded px-1.5 py-px text-[10.5px] font-medium', SEVERITY_META[incident.severity].chip)}>{SEVERITY_META[incident.severity].label}</span>
                  <IncidentStatusBadge status={incident.status} />
                  <SourceBadge source={incident.source} />
                </span>
                <span className="mt-1 block text-[11px] text-muted-foreground">
                  {entry.camera ? `${entry.camera.id} · ${entry.camera.name}` : 'Site-wide, no camera'}
                  {entry.zone ? ` · ${ZONE_LABELS[entry.zone]}` : ''} · {formatDate(entry.event.timestamp)} {formatTime(entry.event.timestamp)}
                  {incident.investigation ? ` · ${incident.investigation.id}` : ''}
                </span>
              </span>
              <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden />
            </button>

            {open && (
              <div id={`incident-${incident.id}`} className="flex flex-col gap-5 border-t border-border px-4 py-4" data-testid="incident-detail">
                <div className="flex flex-col gap-1.5">
                  <p className="text-sm leading-relaxed">{incident.summary}</p>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><FlaskConical className="size-3 text-warning" /> Simulated incident. This summary is assembled from recorded fields, not written by an AI.</p>
                </div>

                <div className="grid gap-5 @min-[900px]:grid-cols-2">
                  <section aria-label="Timeline" className="flex flex-col gap-2">
                    <h3 className="text-sm font-medium">Timeline</h3>
                    <ol className="relative flex flex-col gap-3 border-l border-border pl-4">
                      {incident.timeline.map((t, i) => (
                        <li key={`${t.at}-${i}`} className="relative text-xs" data-testid="timeline-item">
                          <span className="absolute top-1 -left-[21px] size-2 rounded-full bg-primary ring-4 ring-card" aria-hidden />
                          <p className="flex flex-wrap items-baseline gap-x-2">
                            <time className="font-mono text-[11px] text-muted-foreground" dateTime={new Date(t.at).toISOString()}>{formatTime(t.at)}</time>
                            <span className="font-medium">{t.label}</span>
                            <span className="text-[10px] text-muted-foreground uppercase">{KIND_LABEL[t.kind]}</span>
                          </p>
                          {t.detail && <p className="text-muted-foreground">{t.detail}</p>}
                        </li>
                      ))}
                    </ol>
                  </section>

                  <div className="flex flex-col gap-5">
                    <section aria-label="Linked investigation" className="flex flex-col gap-2">
                      <h3 className="text-sm font-medium">Linked investigation</h3>
                      {incident.investigation ? (
                        <div className="rounded-lg border border-border p-3 text-xs">
                          <p className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{incident.investigation.id}</span>
                            <span className="font-medium">{incident.investigation.statusLabel}</span>
                          </p>
                          <p className="mt-1">{incident.investigation.title}</p>
                          <p className="mt-1 text-muted-foreground">{incident.investigation.summary}</p>
                        </div>
                      ) : (
                        <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">No investigation has been opened for this incident.</p>
                      )}
                      {incident.anomaly && (
                        <p className="flex items-start gap-1.5 rounded-md border border-primary/20 bg-primary-subtle/60 p-2 text-xs text-muted-foreground">
                          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-accent-foreground" />
                          <span><span className="font-medium text-accent-foreground">AI anomaly (simulated) · {Math.round(incident.anomaly.confidence * 100)}%.</span> {incident.anomaly.title}: {incident.anomaly.detail}</span>
                        </p>
                      )}
                    </section>

                    <section aria-label="Evidence references" className="flex flex-col gap-2">
                      <h3 className="text-sm font-medium">Evidence references</h3>
                      {incident.evidence.length ? (
                        <>
                          <ul className="grid gap-2 @min-[520px]:grid-cols-2">
                            {evidenceItems.slice(0, 4).map((e) => (
                              <li key={e.id} className="flex flex-col gap-1">
                                <EvidenceThumbnail evidence={e} />
                                <p className="text-[11px] text-muted-foreground"><span className="font-mono text-foreground">{e.id}</span> · {e.description}</p>
                              </li>
                            ))}
                          </ul>
                          <p className="text-[11px] text-muted-foreground" data-testid="evidence-count">
                            {incident.evidence.length} evidence item{incident.evidence.length === 1 ? '' : 's'}: {incident.evidence.map((e) => e.id).join(', ')}. Frames are simulated placeholders, not footage.
                          </p>
                        </>
                      ) : (
                        <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">No evidence attached to this incident.</p>
                      )}
                    </section>

                    {incident.related.length > 0 && (
                      <section aria-label="Related events" className="flex flex-col gap-2">
                        <h3 className="text-sm font-medium">Related events</h3>
                        <ul className="divide-y divide-border rounded-lg border border-border text-xs">
                          {incident.related.map((r) => (
                            <li key={r.entry.event.id}>
                              <Link to={`/events?event=${r.entry.event.id}`} className="flex flex-col px-3 py-2 hover:bg-surface-raised focus-visible:bg-surface-raised focus-visible:outline-none">
                                <span className="flex gap-2"><span className="min-w-0 flex-1 truncate font-medium">{r.entry.event.title}</span><span className="font-mono text-[11px] text-muted-foreground">{formatTime(r.entry.event.timestamp)}</span></span>
                                <span className="text-muted-foreground">{r.entry.camera ? `${r.entry.camera.id} · ` : ''}{r.note}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
                  {incident.isAlert && <Button asChild size="sm" variant="outline"><Link to={`/alerts?alert=${incident.id}`}><Siren /> Alert</Link></Button>}
                  {incident.investigation && <Button asChild size="sm" variant="outline"><Link to={`/investigations/${incident.investigation.id}`}><FileSearch /> Investigation</Link></Button>}
                  <Button asChild size="sm" variant="outline"><Link to={`/events?event=${incident.id}`}><History /> Event History</Link></Button>
                  {entry.camera && <Button asChild size="sm" variant="outline"><Link to={`/cameras/${entry.camera.id}`}><Video /> {entry.camera.id}</Link></Button>}
                  <Button size="sm" disabled={busy} onClick={() => onExport(incident.id)}><Download /> Export incident PDF</Button>
                </div>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
