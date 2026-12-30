import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, ChevronRight, Clock, Download, FileSearch, MapPin, StickyNote, UserCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { incidentLabel } from '@/features/assistant/lib/incidents'
import { formatDate, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { AckBadge, ReviewBadge, SeverityBadge, StatusBadge } from './components/badges'
import { CaseDialogs, type PendingAction } from './components/case-dialogs'
import { EvidenceGallery, EvidencePreview } from './components/evidence-gallery'
import { MultiCameraTimeline } from './components/multi-camera-timeline'
import {
  ActivityLogPanel,
  AiSummaryPanel,
  ConfidencePanel,
  HumanReviewPanel,
  NotesPanel,
  Panel,
  RelatedCamerasPanel,
  RelatedEventsPanel,
} from './components/side-panels'
import { STATUS_META, STATUS_ORDER } from './lib/presentation'
import { downloadReport } from './lib/report'
import { useInvestigation } from './lib/use-investigations'

export function InvestigationDetailPage() {
  const { investigationId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const listSearch = ((location.state ?? {}) as { listSearch?: string }).listSearch ?? ''
  const inv = useInvestigation(investigationId)

  const [pending, setPending] = useState<PendingAction | null>(null)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [flash, setFlash] = useState('')
  const flashTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(flashTimer.current), [])

  const exportReport = () => {
    if (!inv) return
    const name = downloadReport(inv)
    setFlash(`Report downloaded: ${name}`)
    window.clearTimeout(flashTimer.current)
    flashTimer.current = window.setTimeout(() => setFlash(''), 6000)
  }

  if (!inv) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <FileSearch className="mx-auto size-6 text-muted-foreground" />
          <h1 className="mt-2 text-base font-semibold">Investigation not found</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {investigationId ? `${investigationId} is not in the demo data.` : 'No investigation was specified.'}
          </p>
          <Button asChild className="mt-4">
            <Link to="/investigations"><ArrowLeft /> Back to Investigations</Link>
          </Button>
        </div>
      </div>
    )
  }

  const alertLabel = inv.primaryEvent ? incidentLabel(inv.primaryEvent.id) : null

  return (
    <div className="@container h-full overflow-y-auto">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 p-5 @min-[1100px]:p-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <button type="button" onClick={() => navigate(`/investigations${listSearch}`)} className="flex items-center gap-1 hover:text-foreground">
            <ArrowLeft className="size-3.5" /> Investigations
          </button>
          <ChevronRight className="size-3" />
          <span className="font-mono text-foreground">{inv.id}</span>
        </nav>

        {/* Header and management actions */}
        <header className="rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">{inv.id}</span>
            <SeverityBadge severity={inv.severity} />
            <StatusBadge status={inv.status} />
            <AckBadge acknowledged={inv.acknowledged} />
            <ReviewBadge state={inv.review.state} />
          </div>
          <h1 className="mt-2 text-xl font-semibold tracking-tight">{inv.title}</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{inv.summary}</p>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Investigation actions">
              {!inv.acknowledged && (
                <Button size="sm" onClick={() => setPending({ kind: 'acknowledge' })}>
                  <Check /> Acknowledge
                </Button>
              )}
              {inv.review.state === 'not-requested' && (
                <Button size="sm" variant="outline" onClick={() => setPending({ kind: 'request-review' })}>
                  <UserCheck /> Mark for human review
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => document.getElementById('inv-note')?.focus()}>
                <StickyNote /> Add note
              </Button>
              <Button size="sm" variant="outline" onClick={exportReport}>
                <Download /> Export report
              </Button>
            </div>

            <div className="flex items-center gap-2" role="radiogroup" aria-label="Investigation status">
              <span className="text-xs text-muted-foreground">Status</span>
              <div className="flex rounded-md border border-border bg-background p-0.5">
                {STATUS_ORDER.map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={inv.status === s}
                    title={STATUS_META[s].hint}
                    onClick={() => inv.status !== s && setPending({ kind: 'status', to: s })}
                    className={cn(
                      'h-7 rounded-[5px] px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground',
                      inv.status === s && 'bg-primary-subtle text-accent-foreground',
                    )}
                  >
                    {STATUS_META[s].label}
                  </button>
                ))}
              </div>
            </div>
            <p role="status" aria-live="polite" className="min-h-4 text-xs text-success">{flash}</p>
          </div>
        </header>

        <div className="grid items-start gap-5 @min-[1100px]:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-5">
            <Panel title="Incident overview" icon={FileSearch}>
              <dl className="grid gap-x-6 gap-y-3 text-sm @min-[700px]:grid-cols-2">
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5" /> Location</dt>
                  <dd className="mt-0.5">{inv.location}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Source alert</dt>
                  <dd className="mt-0.5">{inv.primaryEvent ? `${alertLabel}: ${inv.primaryEvent.title}` : 'No longer in the live feed'}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="size-3.5" /> First detected</dt>
                  <dd className="mt-0.5 font-mono text-xs">{formatDate(inv.firstDetected)} · {formatTime(inv.firstDetected)}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="size-3.5" /> Last observed</dt>
                  <dd className="mt-0.5 font-mono text-xs">{formatDate(inv.lastObserved)} · {formatTime(inv.lastObserved)}</dd>
                </div>
              </dl>
            </Panel>
            <MultiCameraTimeline investigation={inv} onPreview={setPreviewId} />
            <EvidenceGallery investigation={inv} onPreview={setPreviewId} />
          </div>

          <aside className="flex min-w-0 flex-col gap-5">
            <AiSummaryPanel investigation={inv} />
            <ConfidencePanel investigation={inv} />
            <HumanReviewPanel investigation={inv} onRequest={() => setPending({ kind: 'request-review' })} onComplete={() => setPending({ kind: 'complete-review' })} />
            <RelatedCamerasPanel investigation={inv} />
            <RelatedEventsPanel investigation={inv} />
            <NotesPanel investigation={inv} />
            <ActivityLogPanel investigation={inv} />
          </aside>
        </div>
      </div>

      <EvidencePreview investigation={inv} evidenceId={previewId} onChange={setPreviewId} />
      <CaseDialogs key={pending?.kind ?? 'none'} investigation={inv} pending={pending} onClose={() => setPending(null)} />
    </div>
  )
}
