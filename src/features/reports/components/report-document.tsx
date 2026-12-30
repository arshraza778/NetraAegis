import { createPortal } from 'react-dom'

import { SEVERITY_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { Camera } from '@/features/dashboard/types'
import { formatDate, formatTime } from '@/lib/format'

import { formatDay } from '../lib/period'
import { describeFilters, INCIDENT_STATUS_LABEL } from '../lib/report'
import type { Report } from '../types'
import { CameraActivityBars, SeverityChart, TrendChart } from './charts'
import { HealthPanel } from './health-panel'

const PRINT_CSS = `
@media print {
  @page { size: A4; margin: 14mm; }
  html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
  #root { display: none !important; }
}`

const stamp = (ts: number) => `${formatDate(ts)} ${formatTime(ts)}`

/**
 * The paper version of the report. It is rendered outside the app shell and is
 * invisible on screen; when printing, the app is hidden and only this is shown.
 * Light colours keep it readable (and cheap) on paper.
 */
export function ReportDocument({ report, cameras }: { report: Report; cameras: Camera[] }) {
  const f = describeFilters(report.filters, cameras)
  const { stats, coverage } = report
  const mixed = stats.observed > 0

  return createPortal(
    <div id="report-print-root" className="hidden bg-white p-0 text-[11px] leading-relaxed text-slate-900 print:block [-webkit-print-color-adjust:exact] [print-color-adjust:exact]" data-testid="print-document">
      <style>{PRINT_CSS}</style>
      <header className="border-b-4 border-violet-600 pb-2">
        <h1 className="text-2xl font-bold">Security Activity Report</h1>
        <p className="text-sm text-slate-600">{report.society} · {report.period.label}</p>
      </header>

      <p className="my-3 rounded border border-amber-500 bg-amber-50 p-2 text-amber-900">
        <strong>SIMULATED DATA.</strong>{' '}
        {mixed
          ? `This report mixes ${stats.observed} real observation(s) with ${stats.simulated} simulated record(s). Simulated records are marked SIMULATED.`
          : 'Every event, alert, evidence frame and AI anomaly in this report is simulated demo data. No real camera observations are included, and nothing here is a real security incident.'}
      </p>

      <section className="mb-3">
        <p>Period: {report.period.label} ({report.period.mode === 'custom' ? 'custom range' : `${report.period.mode} report`})</p>
        <p>Filters: {f.camera} · {f.zone} · {f.severity}</p>
        <p>Records held: {coverage.earliest !== undefined && coverage.latest !== undefined ? `${stamp(coverage.earliest)} to ${stamp(coverage.latest)} (${coverage.total} records)` : 'none'}</p>
        <p className="text-slate-500">Generated {stamp(report.generatedAt)}. Days or hours outside the records held have no data (missing data, not zero activity).</p>
      </section>

      <section className="mb-3 grid grid-cols-4 gap-2" aria-label="Key figures">
        {[
          ['Total events', String(stats.events), `${stats.highSeverity} high severity`],
          ['Alerts', String(stats.alerts), `${stats.activeAlerts} active`],
          ['Resolved incidents', `${stats.resolvedIncidents}/${stats.incidents}`, `${stats.inProgressIncidents} in progress · ${stats.openIncidents} open`],
          ['Camera health', `${report.health.healthy}/${report.health.total}`, `${report.health.degraded} degraded · ${report.health.critical} critical`],
        ].map(([label, value, sub]) => (
          <div key={label} className="rounded border border-slate-300 p-2">
            <p className="text-slate-500">{label}</p>
            <p className="text-xl font-bold">{value}</p>
            <p className="text-slate-500">{sub}</p>
          </div>
        ))}
      </section>

      <section className="mb-3 break-inside-avoid text-slate-700">
        <h2 className="mb-1 text-sm font-bold text-violet-700">Event trend</h2>
        <TrendChart buckets={report.trend} />
      </section>
      <section className="mb-3 break-inside-avoid text-slate-700">
        <h2 className="mb-1 text-sm font-bold text-violet-700">Severity distribution</h2>
        <SeverityChart slices={report.severity} />
      </section>
      <section className="mb-3 break-inside-avoid text-slate-700">
        <h2 className="mb-1 text-sm font-bold text-violet-700">Camera activity</h2>
        <CameraActivityBars rows={report.cameraActivity} linkCameras={false} />
      </section>
      <section className="mb-3 break-inside-avoid text-slate-700">
        <h2 className="mb-1 text-sm font-bold text-violet-700">Camera health (current status)</h2>
        <HealthPanel health={report.health} />
      </section>

      <h2 className="mt-4 mb-1 border-b border-slate-300 text-sm font-bold text-violet-700">Incident summary reports ({report.incidents.length})</h2>
      {report.incidents.length === 0 ? (
        <p className="text-slate-500">No incidents match this period and these filters.</p>
      ) : (
        <>
          <p className="mb-2 text-slate-500">Summaries are assembled from recorded fields of existing alerts and investigations. No text in this report was written by an AI.</p>
          {report.incidents.map((i) => (
            <article key={i.id} className="mb-3 break-inside-avoid rounded border border-slate-300 p-2" data-testid="print-incident">
              <h3 className="flex flex-wrap items-baseline gap-2 text-[12px] font-bold">
                <span className="font-mono">{i.label}</span> {i.title}
                <span className="ml-auto text-[9px] font-bold tracking-wide text-amber-800">
                  {SEVERITY_META[i.severity].label.toUpperCase()} | {INCIDENT_STATUS_LABEL[i.status].toUpperCase()} | {i.source.origin === 'simulated' ? 'SIMULATED' : 'REAL OBSERVATION'}
                </span>
              </h3>
              <p className="text-slate-500">
                {i.entry.camera ? `${i.entry.camera.id} · ${i.entry.camera.name}` : 'Site-wide, no camera'}
                {i.entry.zone ? ` · ${ZONE_LABELS[i.entry.zone]}` : ''} · {stamp(i.entry.event.timestamp)}
              </p>
              <p className="my-1">{i.summary}</p>
              <p className="font-semibold">Linked investigation: {i.investigation ? `${i.investigation.id} · ${i.investigation.title} (${i.investigation.statusLabel})` : 'none'}</p>
              <p className="mt-1 font-semibold text-violet-700">Timeline</p>
              <ul className="ml-3 list-disc">
                {i.timeline.map((t, k) => (
                  <li key={k}><span className="font-mono">{formatTime(t.at)}</span> {t.label}{t.detail ? ` (${t.detail})` : ''}</li>
                ))}
              </ul>
              <p className="mt-1 font-semibold text-violet-700">Evidence references</p>
              {i.evidence.length ? (
                <ul className="ml-3 list-disc">
                  {i.evidence.map((e) => (
                    <li key={e.id}><span className="font-mono">{e.id}</span> · {e.description} ({e.cameraId}, {formatTime(e.at)})</li>
                  ))}
                </ul>
              ) : (
                <p className="ml-3 text-slate-500">No evidence attached to this incident.</p>
              )}
              {i.evidence.length > 0 && <p className="ml-3 text-slate-500">Evidence frames are simulated placeholders, not footage.</p>}
              {i.anomaly && <p className="mt-1 text-amber-800">AI anomaly (simulated, {Math.round(i.anomaly.confidence * 100)}% confidence): {i.anomaly.title}. {i.anomaly.detail}</p>}
            </article>
          ))}
        </>
      )}
      <footer className="mt-4 border-t border-slate-300 pt-1 text-[9px] text-slate-500">VI Platform · Simulated demo data, not real observations · {formatDay(report.generatedAt)}</footer>
    </div>,
    document.body,
  )
}
