import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Download, Eye, FileBarChart, FlaskConical, Info, Loader2, Printer } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { formatDate, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { CameraActivityBars, SeverityChart, TrendChart } from './components/charts'
import { HealthPanel } from './components/health-panel'
import { IncidentReports } from './components/incident-reports'
import { ReportDocument } from './components/report-document'
import { ReportToolbar } from './components/report-toolbar'
import { StatCards } from './components/stat-cards'
import { toDay } from './lib/period'
import { useReport, useReportParams } from './lib/use-report'

function Panel({ title, note, className, children }: { title: string; note?: string; className?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className={cn('flex flex-col gap-3 rounded-xl border border-border bg-card p-4', className)}>
      <div>
        <h2 className="text-sm font-medium">{title}</h2>
        {note && <p className="text-[11px] text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  )
}

const stamp = (ts: number) => `${formatDate(ts)} ${formatTime(ts)}`

/** Reports: period statistics, charts and incident summaries from the platform's existing records. */
export function ReportsPage() {
  const params = useReportParams()
  const [generatedAt, setGeneratedAt] = useState(() => Date.now())
  const { report, investigations, openedAt } = useReport(params, generatedAt)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const { period, stats, coverage } = report

  const outsideCoverage = coverage.earliest === undefined || coverage.latest === undefined || period.start < coverage.earliest || period.end > coverage.latest

  const print = () => {
    // Stamp the paper copy with the print time, then print once it has rendered.
    flushSync(() => setGeneratedAt(Date.now()))
    const previousTitle = document.title
    document.title = `Security Activity Report · ${period.label}`
    const restore = () => {
      document.title = previousTitle
      window.removeEventListener('afterprint', restore)
    }
    window.addEventListener('afterprint', restore)
    window.print()
  }

  const exportPdf = async (incidentId?: string) => {
    setBusy(true)
    setNotice(null)
    try {
      const stamped = { ...report, generatedAt: Date.now() }
      const { generateReportPdf, reportFileName } = await import('./lib/pdf')
      const bytes = await generateReportPdf(stamped, { cameras: DEMO_CAMERAS, incidentId })
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.download = reportFileName(stamped, incidentId)
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1500)
      setNotice({ kind: 'ok', text: `Saved ${link.download}` })
    } catch {
      setNotice({ kind: 'error', text: 'The PDF could not be created. Try again, or use Print and choose “Save as PDF”.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="@container h-full overflow-y-auto">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 p-5 pb-24 @min-[1100px]:p-6 @min-[1100px]:pb-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight"><FileBarChart className="size-5 text-primary" /> Reports</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">{report.society} · {period.label}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={print}><Printer /> Print report</Button>
            <Button size="sm" disabled={busy} onClick={() => exportPdf()}>
              {busy ? <Loader2 className="animate-spin" /> : <Download />} {busy ? 'Preparing PDF…' : 'Export PDF'}
            </Button>
          </div>
        </div>

        {notice && (
          <p role={notice.kind === 'error' ? 'alert' : 'status'} className={cn('rounded-md border px-3 py-2 text-xs', notice.kind === 'error' ? 'border-destructive/40 bg-destructive/10 text-red-300' : 'border-success/30 bg-success/10 text-green-300')}>
            {notice.text}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground" data-testid="source-legend">
          <span className="flex items-center gap-1.5"><FlaskConical className="size-3.5 text-warning" /> <b className="font-medium text-amber-300">Simulated</b> generated by this demo; no camera saw it</span>
          <span className="flex items-center gap-1.5"><Eye className="size-3.5 text-success" /> <b className="font-medium text-green-300">Real observation</b> from a connected camera feed</span>
          <span className="ml-auto text-foreground" data-testid="source-counts">
            {stats.observed === 0 ? `No camera feed is connected: all ${stats.simulated} events in this report are simulated.` : `${stats.observed} real · ${stats.simulated} simulated events`}
          </span>
        </div>

        <ReportToolbar params={params} period={period} now={openedAt} onChange={params.update} />

        <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground" data-testid="coverage">
          <Info className="size-3.5" />
          {coverage.earliest !== undefined && coverage.latest !== undefined
            ? `The platform holds ${coverage.total} simulated records from ${stamp(coverage.earliest)} to ${stamp(coverage.latest)}.`
            : 'The platform holds no records.'}
          {outsideCoverage && ' Hours or days outside that window have no data; that is missing data, not zero activity.'}
        </p>

        {stats.events === 0 && coverage.latest !== undefined && !period.inverted && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border p-4" data-testid="empty-period">
            <p className="text-sm text-muted-foreground">No records for {period.label}{params.filters.camera !== 'all' || params.filters.zone !== 'all' || params.filters.severity !== 'all' ? ' with these filters' : ''}.</p>
            <Button variant="outline" size="sm" onClick={() => params.update({ view: 'daily', date: toDay(coverage.latest as number), camera: 'all', zone: 'all', severity: 'all' })}>
              Show the day with the latest records
            </Button>
          </div>
        )}

        <StatCards report={report} />

        <div className="grid gap-4 @min-[1100px]:grid-cols-3">
          <Panel title="Event trend" note={`Events per ${period.granularity === 'hour' ? 'hour' : period.granularity === 'day' ? 'day' : 'week'}, with alerts highlighted`} className="@min-[1100px]:col-span-2">
            <TrendChart buckets={report.trend} />
          </Panel>
          <Panel title="Severity distribution" note="Share of events by severity">
            <SeverityChart slices={report.severity} />
          </Panel>
          <Panel title="Camera activity" note="Events per camera (dot shows current health)" className="@min-[1100px]:col-span-2">
            <CameraActivityBars rows={report.cameraActivity} />
          </Panel>
          <Panel title="Camera health" note="Current status, simulated telemetry">
            <HealthPanel health={report.health} />
          </Panel>
        </div>

        <section aria-label="Incident summary reports" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">Incident summary reports</h2>
              <p className="text-xs text-muted-foreground">{report.incidents.length} incident{report.incidents.length === 1 ? '' : 's'} (alerts and investigated events). Summaries are assembled from recorded fields; nothing is written by an AI.</p>
            </div>
          </div>
          <IncidentReports
            incidents={report.incidents}
            investigations={investigations}
            openId={params.incidentId}
            onToggle={(id) => params.update({ incidentId: id })}
            onExport={(id) => exportPdf(id)}
            busy={busy}
          />
        </section>
      </div>

      <ReportDocument report={report} cameras={DEMO_CAMERAS} />
    </div>
  )
}
