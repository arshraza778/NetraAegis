import { DEMO_SOCIETY } from '@/features/dashboard/data/demo-data'
import { incidentLabel } from '@/features/assistant/lib/incidents'

import type { Investigation } from '../types'
import { confidenceLevel, OUTCOME_LABELS, REVIEW_META, SEVERITY_META, STATUS_META } from './presentation'

const esc = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const stamp = (ts: number) => new Date(ts).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'medium', hour12: false })
const pct = (c: number) => `${Math.round(c * 100)}% (${confidenceLevel(c).label})`

/** Self-contained, printable HTML report. Everything in it is simulated demo data. */
export function buildReportHtml(inv: Investigation, generatedAt = Date.now()): string {
  const rows = (cells: string[][]) => cells.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')
  const list = (items: string[]) => (items.length ? `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '<p class="muted">None.</p>')

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(inv.id)} investigation report</title>
<style>
body{font:14px/1.55 system-ui,sans-serif;color:#1b1b24;max-width:900px;margin:32px auto;padding:0 20px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:15px;margin:26px 0 8px;border-bottom:1px solid #ddd;padding-bottom:4px;color:#5b32b4}
table{border-collapse:collapse;width:100%;font-size:13px}td,th{border:1px solid #ddd;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f3f0fb}
.banner{background:#fff4d6;border:1px solid #e8b94a;padding:10px 12px;border-radius:6px;font-size:13px}.muted{color:#6b6b78}
dl{display:grid;grid-template-columns:180px 1fr;gap:4px 12px;margin:0}dt{color:#6b6b78}dd{margin:0}
@media print{body{margin:0}}
</style></head><body>
<p class="muted">${esc(DEMO_SOCIETY.name)} · Visual Intelligence Platform · Investigation report</p>
<h1>${esc(inv.id)}: ${esc(inv.title)}</h1>
<p class="banner"><strong>Simulated demo data.</strong> This report was generated from placeholder data. No real CCTV footage, AI analysis or person identification is involved, and the evidence items are placeholders, not recordings. Nothing here establishes that a crime occurred or who any person is.</p>
<h2>Incident summary</h2><p>${esc(inv.summary)}</p>
<h2>Case details</h2><dl>
<dt>Severity</dt><dd>${SEVERITY_META[inv.severity].label}</dd>
<dt>Status</dt><dd>${STATUS_META[inv.status].label}</dd>
<dt>Acknowledged</dt><dd>${inv.acknowledged ? 'Yes' : 'No'}</dd>
<dt>Location</dt><dd>${esc(inv.location)}</dd>
<dt>First detected</dt><dd>${stamp(inv.firstDetected)}</dd>
<dt>Last observed</dt><dd>${stamp(inv.lastObserved)}</dd>
<dt>Source alert</dt><dd>${inv.primaryEvent ? `${esc(incidentLabel(inv.primaryEvent.id))}: ${esc(inv.primaryEvent.title)}` : 'No longer in the live feed'}</dd>
<dt>Report generated</dt><dd>${stamp(generatedAt)}</dd></dl>
<h2>Related cameras (${inv.cameras.length})</h2>
<table><tr><th>Camera</th><th>Name</th><th>Location</th></tr>${rows(inv.cameras.map((c) => [esc(c.id), esc(c.name), esc(c.location)]))}</table>
<h2>Related events</h2>${inv.relatedEvents.length ? `<table><tr><th>Event</th><th>Title</th><th>Time</th><th>Relation</th></tr>${rows(inv.relatedEvents.map(({ event, relation }) => [esc(incidentLabel(event.id)), esc(event.title), stamp(event.timestamp), esc(relation)]))}</table>` : '<p class="muted">No other related events.</p>'}
<h2>Multi-camera timeline</h2>
<table><tr><th>Time</th><th>Camera</th><th>Observation</th><th>Confidence</th><th>Evidence</th></tr>${rows(inv.timeline.map((t) => [stamp(t.timestamp), `${esc(t.cameraId)}${t.camera ? ` · ${esc(t.camera.name)}` : ''}`, esc(t.observation), pct(t.confidence), esc(t.evidenceId)]))}</table>
<h2>Evidence (simulated placeholders)</h2>
<table><tr><th>ID</th><th>Camera</th><th>Time</th><th>Description</th></tr>${rows(inv.evidence.map((e) => [esc(e.id), esc(e.cameraId), stamp(e.timestamp), `${esc(e.description)} <em>(simulated placeholder)</em>`]))}</table>
<h2>AI-generated summary (simulated)</h2>
<p><strong>${esc(inv.ai.headline)}</strong></p>${inv.ai.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}
<p><strong>Confidence:</strong> ${pct(inv.ai.confidence)}. ${esc(inv.ai.confidenceNote)}</p>
<p><strong>Uncertainty and limits</strong></p>${list(inv.ai.uncertainties)}
<p><strong>Suggested next steps for a human operator</strong></p>${list(inv.ai.nextSteps)}
<h2>Human review</h2><dl>
<dt>Status</dt><dd>${REVIEW_META[inv.review.state].label}</dd>
${inv.review.requestedAt ? `<dt>Requested</dt><dd>${stamp(inv.review.requestedAt)} by ${esc(inv.review.requestedBy ?? 'unknown')}</dd>` : ''}
${inv.review.reason ? `<dt>Reason</dt><dd>${esc(inv.review.reason)}</dd>` : ''}
${inv.review.outcome ? `<dt>Outcome</dt><dd>${esc(OUTCOME_LABELS[inv.review.outcome])}${inv.review.comment ? `: ${esc(inv.review.comment)}` : ''}</dd>` : ''}</dl>
<h2>Investigation notes</h2>${inv.notes.length ? `<table><tr><th>Time</th><th>Author</th><th>Note</th></tr>${rows(inv.notes.map((n) => [stamp(n.createdAt), esc(n.author), esc(n.text)]))}</table>` : '<p class="muted">No notes added.</p>'}
<h2>Activity log</h2><table><tr><th>Time</th><th>Action</th></tr>${rows(inv.activity.map((a) => [stamp(a.at), esc(a.text)]))}</table>
</body></html>`
}

export const reportFilename = (inv: Investigation, at = Date.now()) => {
  const d = new Date(at)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${inv.id}-report-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.html`
}

export function downloadReport(inv: Investigation) {
  const now = Date.now()
  const blob = new Blob([buildReportHtml(inv, now)], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = reportFilename(inv, now)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return link.download
}
