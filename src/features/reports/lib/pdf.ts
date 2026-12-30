import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib'

import { SEVERITY_META } from '@/features/dashboard/lib/presentation'
import type { Camera } from '@/features/dashboard/types'
import { formatDate, formatTime } from '@/lib/format'

import type { IncidentReport, Report } from '../types'
import { CHART } from './palette'
import { formatDay } from './period'
import { describeFilters, INCIDENT_STATUS_LABEL } from './report'
import { niceMax } from './scale'

const PAGE_W = 595.28
const PAGE_H = 841.89
const M = 42
const CONTENT_W = PAGE_W - M * 2
const FOOTER_H = 34

const hex = (value: string) => {
  const n = parseInt(value.slice(1), 16)
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}
const COLOR = {
  ink: hex('#1f2937'),
  muted: hex('#6b7280'),
  line: hex('#e5e7eb'),
  purple: hex('#7c3aed'),
  amberText: hex('#92400e'),
  amberFill: hex('#fffbeb'),
  amberLine: hex('#f59e0b'),
  panel: hex('#f9fafb'),
}

export interface PdfOptions {
  /** Cameras, for naming the camera filter */
  cameras: Camera[]
  /** Export just this incident instead of the whole report */
  incidentId?: string
}

/** Stand-ins for characters the PDF's built-in font cannot draw. */
const REPLACEMENTS: Record<string, string> = { '→': '->', '←': '<-', '✓': 'v', '≤': '<=', '≥': '>=', '×': 'x', '\u00a0': ' ', '\u2009': ' ' }

class Writer {
  page!: PDFPage
  y = 0
  private allowed: Set<number>

  readonly doc: PDFDocument
  readonly font: PDFFont
  readonly bold: PDFFont

  constructor(doc: PDFDocument, font: PDFFont, bold: PDFFont) {
    this.doc = doc
    this.font = font
    this.bold = bold
    this.allowed = new Set(font.getCharacterSet())
    this.newPage()
  }

  newPage() {
    this.page = this.doc.addPage([PAGE_W, PAGE_H])
    this.y = PAGE_H - M
  }

  ensure(height: number) {
    if (this.y - height < M + FOOTER_H) this.newPage()
  }

  safe(text: string) {
    let out = ''
    for (const ch of text.replace(/\s+/g, ' ')) {
      const mapped = REPLACEMENTS[ch] ?? ch
      out += [...mapped].map((c) => (this.allowed.has(c.codePointAt(0) as number) ? c : '?')).join('')
    }
    return out
  }

  width(text: string, size: number, font = this.font) {
    return font.widthOfTextAtSize(text, size)
  }

  /** Word-wraps `text` into lines no wider than `maxWidth`. */
  wrap(text: string, size: number, maxWidth: number, font = this.font): string[] {
    const lines: string[] = []
    let line = ''
    for (const word of this.safe(text).split(' ').filter(Boolean)) {
      let w = word
      while (this.width(w, size, font) > maxWidth) {
        // break an over-long token
        let cut = w.length - 1
        while (cut > 1 && this.width(w.slice(0, cut), size, font) > maxWidth) cut -= 1
        if (line) { lines.push(line); line = '' }
        lines.push(w.slice(0, cut))
        w = w.slice(cut)
      }
      const next = line ? `${line} ${w}` : w
      if (this.width(next, size, font) <= maxWidth) line = next
      else { lines.push(line); line = w }
    }
    if (line) lines.push(line)
    return lines.length ? lines : ['']
  }

  /** Draws wrapped text at the cursor and moves it down. */
  para(text: string, opts: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; x?: number; width?: number; gap?: number; lead?: number } = {}) {
    const size = opts.size ?? 9.5
    const font = opts.bold ? this.bold : this.font
    const x = opts.x ?? M
    const lead = opts.lead ?? size * 1.42
    for (const line of this.wrap(text, size, opts.width ?? CONTENT_W - (x - M), font)) {
      this.ensure(lead)
      this.y -= lead
      this.page.drawText(line, { x, y: this.y + size * 0.25, size, font, color: opts.color ?? COLOR.ink })
    }
    this.y -= opts.gap ?? 0
  }

  /** Draws one line of text at an absolute position on the current page. */
  at(text: string, x: number, y: number, size: number, opts: { bold?: boolean; color?: ReturnType<typeof rgb>; right?: boolean } = {}) {
    const font = opts.bold ? this.bold : this.font
    const t = this.safe(text)
    this.page.drawText(t, { x: opts.right ? x - this.width(t, size, font) : x, y, size, font, color: opts.color ?? COLOR.ink })
  }

  heading(text: string) {
    this.ensure(40)
    this.y -= 14
    this.para(text, { size: 12.5, bold: true, color: COLOR.purple })
    this.page.drawLine({ start: { x: M, y: this.y - 2 }, end: { x: M + CONTENT_W, y: this.y - 2 }, thickness: 0.6, color: COLOR.line })
    this.y -= 8
  }

  rule() {
    this.page.drawLine({ start: { x: M, y: this.y }, end: { x: M + CONTENT_W, y: this.y }, thickness: 0.5, color: COLOR.line })
  }
}

const fmt = (ts: number) => `${formatDate(ts)} ${formatTime(ts)}`
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function banner(w: Writer, report: Report) {
  const { observed, simulated } = report.stats
  const text =
    observed === 0
      ? 'Every event, alert, evidence frame and AI anomaly in this report is simulated demo data. No real camera observations are included, and nothing here is a real security incident.'
      : `This report mixes ${plural(observed, 'real observation')} with ${plural(simulated, 'simulated record')}. Simulated records are marked SIMULATED.`
  const lines = w.wrap(text, 9, CONTENT_W - 20)
  const h = 24 + lines.length * 12.5
  w.ensure(h + 6)
  w.page.drawRectangle({ x: M, y: w.y - h, width: CONTENT_W, height: h, color: COLOR.amberFill, borderColor: COLOR.amberLine, borderWidth: 0.8 })
  w.at('SIMULATED DATA', M + 10, w.y - 15, 9, { bold: true, color: COLOR.amberText })
  lines.forEach((l, i) => w.at(l, M + 10, w.y - 29 - i * 12.5, 9, { color: COLOR.amberText }))
  w.y -= h + 8
}

function scope(w: Writer, report: Report, cameras: Camera[]) {
  const f = describeFilters(report.filters, cameras)
  const { earliest, latest, total } = report.coverage
  const rows: [string, string][] = [
    ['Period', `${report.period.label}${report.period.mode === 'custom' ? ' (custom range)' : ` (${report.period.mode} report)`}`],
    ['Filters', `${f.camera} · ${f.zone} · ${f.severity}`],
    ['Records held', earliest !== undefined && latest !== undefined ? `${fmt(earliest)} to ${fmt(latest)} (${total} records)` : 'No records'],
  ]
  for (const [label, value] of rows) {
    w.ensure(14)
    w.para(`${label}: ${value}`, { size: 9.5, gap: 1 })
  }
  const outside = earliest === undefined || latest === undefined || report.period.start < earliest || report.period.end > latest
  if (outside) w.para('Parts of this period fall outside the records the platform holds. Those hours or days have no data; that is missing data, not zero activity.', { size: 8.5, color: COLOR.muted, gap: 2 })
  w.para(`Generated ${fmt(report.generatedAt)}.`, { size: 8.5, color: COLOR.muted, gap: 4 })
}

function keyFigures(w: Writer, report: Report) {
  const { stats, health } = report
  const cards: [string, string, string][] = [
    ['Total events', String(stats.events), `${stats.highSeverity} high severity`],
    ['Alerts', String(stats.alerts), `${stats.activeAlerts} active`],
    ['Resolved incidents', `${stats.resolvedIncidents}/${stats.incidents}`, `${stats.inProgressIncidents} in progress · ${stats.openIncidents} open`],
    ['Camera health', `${health.healthy}/${health.total}`, `${health.degraded} degraded · ${health.critical} critical`],
  ]
  const gap = 8
  const cw = (CONTENT_W - gap * 3) / 4
  w.ensure(62)
  const top = w.y
  cards.forEach(([label, value, sub], i) => {
    const x = M + i * (cw + gap)
    w.page.drawRectangle({ x, y: top - 54, width: cw, height: 54, color: COLOR.panel, borderColor: COLOR.line, borderWidth: 0.6 })
    w.at(label, x + 8, top - 14, 8, { color: COLOR.muted })
    w.at(value, x + 8, top - 35, 17, { bold: true })
    w.at(sub, x + 8, top - 48, 7.5, { color: COLOR.muted })
  })
  w.y = top - 62
}

function trendChart(w: Writer, report: Report) {
  w.heading('Event trend')
  const h = 120
  w.ensure(h + 30)
  const left = M + 26
  const plotW = CONTENT_W - 26
  const base = w.y - h
  const max = niceMax(Math.max(0, ...report.trend.map((b) => b.events)))
  for (let i = 0; i <= 4; i++) {
    const y = base + (h * i) / 4
    w.page.drawLine({ start: { x: left, y }, end: { x: left + plotW, y }, thickness: 0.4, color: COLOR.line })
    w.at(String(Math.round((max * i) / 4 * 10) / 10), left - 4, y - 3, 7, { color: COLOR.muted, right: true })
  }
  const n = report.trend.length
  if (n === 0) {
    w.at('No data for this range.', left + plotW / 2 - 50, base + h / 2, 9, { color: COLOR.muted })
  } else {
    const step = plotW / n
    const barW = Math.max(1.2, step * 0.68)
    const stride = Math.ceil(n / Math.floor(plotW / 36))
    report.trend.forEach((b, i) => {
      const x = left + i * step + (step - barW) / 2
      const other = ((b.events - b.alerts) / max) * h
      const alerts = (b.alerts / max) * h
      if (other > 0) w.page.drawRectangle({ x, y: base, width: barW, height: other, color: hex(CHART.events) })
      if (alerts > 0) w.page.drawRectangle({ x, y: base + other, width: barW, height: alerts, color: hex(CHART.alerts) })
      if (i % stride === 0) w.at(b.label, x + barW / 2 - w.width(w.safe(b.label), 7) / 2, base - 11, 7, { color: COLOR.muted })
    })
    if (report.stats.events === 0) w.at('No events recorded in this period.', left + plotW / 2 - 70, base + h / 2, 9, { color: COLOR.muted })
  }
  w.y = base - 18
  w.para(`Purple: events · Amber: alerts. ${plural(report.stats.events, 'event')} and ${plural(report.stats.alerts, 'alert')} in total.`, { size: 8, color: COLOR.muted, gap: 2 })
}

function severityChart(w: Writer, report: Report) {
  w.heading('Severity distribution')
  for (const s of report.severity) {
    w.ensure(16)
    const y = w.y - 12
    w.at(SEVERITY_META[s.severity].label, M, y, 9)
    w.page.drawRectangle({ x: M + 70, y: y - 2, width: 250, height: 9, color: COLOR.panel, borderColor: COLOR.line, borderWidth: 0.4 })
    if (s.count > 0) w.page.drawRectangle({ x: M + 70, y: y - 2, width: Math.max(2, 250 * s.share), height: 9, color: hex(CHART.severity[s.severity]) })
    w.at(`${s.count} (${Math.round(s.share * 100)}%)`, M + 332, y, 9)
    w.y -= 16
  }
  w.y -= 2
}

function cameraActivity(w: Writer, report: Report) {
  w.heading('Camera activity')
  if (!report.cameraActivity.length) {
    w.para('No cameras match the filters.', { size: 9, color: COLOR.muted })
    return
  }
  const max = Math.max(1, ...report.cameraActivity.map((c) => c.events))
  for (const row of report.cameraActivity) {
    w.ensure(16)
    const y = w.y - 12
    w.at(`${row.camera.id} · ${row.camera.name}`, M, y, 8.5)
    w.page.drawRectangle({ x: M + 190, y: y - 2, width: 200, height: 8, color: COLOR.panel, borderColor: COLOR.line, borderWidth: 0.4 })
    if (row.events > 0) {
      w.page.drawRectangle({ x: M + 190, y: y - 2, width: Math.max(2, (200 * (row.events - row.alerts)) / max), height: 8, color: hex(CHART.events) })
      if (row.alerts > 0) w.page.drawRectangle({ x: M + 190 + (200 * (row.events - row.alerts)) / max, y: y - 2, width: Math.max(2, (200 * row.alerts) / max), height: 8, color: hex(CHART.alerts) })
    }
    w.at(`${plural(row.events, 'event')}${row.alerts ? `, ${plural(row.alerts, 'alert')}` : ''}${row.connected ? '' : ' · offline'}`, M + 398, y, 8.5, { color: COLOR.ink })
    w.y -= 15
  }
  w.y -= 2
}

function healthTable(w: Writer, report: Report) {
  w.heading('Camera health (current status)')
  const h = report.health
  w.para(`${h.healthy} of ${h.total} cameras healthy · ${h.degraded} degraded · ${h.critical} critical · ${h.offline} offline. Average health score ${h.averageScore ?? 'n/a'}, average 30-day uptime ${h.averageUptime30d ?? 'n/a'}%. Health values are simulated telemetry and do not depend on the period or severity filter.`, { size: 8.5, color: COLOR.muted, gap: 4 })
  if (!h.attention.length) {
    w.para('All cameras in scope are healthy.', { size: 9 })
    return
  }
  for (const a of h.attention) {
    w.ensure(14)
    const y = w.y - 11
    w.at(`${a.camera.id} · ${a.camera.name}`, M, y, 9)
    w.at(`${a.level} · score ${a.score}`, M + 200, y, 9, { bold: true, color: hex(CHART.health[a.level]) })
    w.y -= 14
    if (a.issue) w.para(a.issue, { size: 8.5, color: COLOR.muted, x: M + 12, gap: 2 })
  }
}

function incident(w: Writer, i: IncidentReport) {
  w.ensure(150)
  w.y -= 10
  const top = w.y
  w.page.drawRectangle({ x: M, y: top - 20, width: CONTENT_W, height: 20, color: COLOR.panel, borderColor: COLOR.line, borderWidth: 0.5 })
  w.at(`${i.label} · ${i.title}`, M + 8, top - 14, 10.5, { bold: true })
  const tags = `${SEVERITY_META[i.severity].label.toUpperCase()}  |  ${INCIDENT_STATUS_LABEL[i.status].toUpperCase()}  |  ${i.source.origin === 'simulated' ? 'SIMULATED' : 'REAL OBSERVATION'}`
  w.at(tags, M + CONTENT_W - 8, top - 14, 7.5, { bold: true, color: i.source.origin === 'simulated' ? COLOR.amberText : COLOR.muted, right: true })
  w.y = top - 24
  const e = i.entry
  w.para(`Camera: ${e.camera ? `${e.camera.id} · ${e.camera.name}` : 'none (site-wide event)'}${e.zone ? ` · zone ${e.zone}` : ''}  ·  Raised ${fmt(e.event.timestamp)}`, { size: 8.5, color: COLOR.muted, gap: 3 })
  w.para(i.summary, { size: 9.5, gap: 4 })

  if (i.investigation) {
    w.para(`Linked investigation: ${i.investigation.id} · ${i.investigation.title} (${i.investigation.statusLabel}). ${plural(i.investigation.evidenceCount, 'evidence item')}, ${plural(i.investigation.cameraCount, 'camera')}.`, { size: 9, bold: true, gap: 3 })
    if (i.investigation.summary) w.para(i.investigation.summary, { size: 8.5, color: COLOR.muted, gap: 3 })
  } else {
    w.para('Linked investigation: none.', { size: 9, bold: true, gap: 3 })
  }

  w.para('Timeline', { size: 9, bold: true, color: COLOR.purple })
  for (const t of i.timeline) {
    w.para(`${formatTime(t.at)}  ${t.label}${t.detail ? ` (${t.detail})` : ''}`, { size: 8.5, x: M + 8, width: CONTENT_W - 8 })
  }
  w.y -= 3

  w.para('Evidence references', { size: 9, bold: true, color: COLOR.purple })
  if (i.evidence.length) {
    for (const ev of i.evidence) w.para(`${ev.id} · ${ev.description} (${ev.cameraId}, ${formatTime(ev.at)})`, { size: 8.5, x: M + 8, width: CONTENT_W - 8 })
    w.para('Evidence frames are simulated placeholders, not footage.', { size: 8, color: COLOR.muted, x: M + 8, gap: 1 })
  } else {
    w.para('No evidence attached to this incident.', { size: 8.5, color: COLOR.muted, x: M + 8 })
  }
  w.y -= 3

  if (i.related.length) {
    w.para('Related events', { size: 9, bold: true, color: COLOR.purple })
    for (const r of i.related) w.para(`${formatTime(r.entry.event.timestamp)}  ${r.entry.event.title} (${r.entry.camera ? `${r.entry.camera.id}, ` : ''}${r.note})`, { size: 8.5, x: M + 8, width: CONTENT_W - 8 })
    w.y -= 3
  }
  if (i.anomaly) {
    w.para(`AI anomaly (simulated, ${Math.round(i.anomaly.confidence * 100)}% confidence): ${i.anomaly.title}. ${i.anomaly.detail}`, { size: 8.5, color: COLOR.amberText, gap: 2 })
  }
  w.y -= 6
  w.rule()
}

/** Builds the report as a PDF document. Everything in it comes from the `report` object. */
export async function generateReportPdf(report: Report, options: PdfOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const w = new Writer(doc, font, bold)

  const single = options.incidentId ? report.incidents.find((i) => i.id === options.incidentId) : undefined
  const title = single ? `Incident Report ${single.label}` : 'Security Activity Report'
  doc.setTitle(`${title} · ${report.period.label}`)
  doc.setAuthor('VI Platform (simulated demo data)')
  doc.setSubject('Simulated demo data. Not a real security record.')
  doc.setCreationDate(new Date(report.generatedAt))

  w.page.drawRectangle({ x: M, y: w.y - 3, width: 46, height: 3, color: COLOR.purple })
  w.y -= 10
  w.para(title, { size: 21, bold: true, gap: 0, lead: 28 })
  w.para(`${report.society} · ${report.period.label}`, { size: 11.5, color: COLOR.muted, gap: 8 })
  banner(w, report)
  scope(w, report, options.cameras)

  if (single) {
    w.heading('Incident report')
    incident(w, single)
  } else {
    w.heading('Key figures')
    keyFigures(w, report)
    trendChart(w, report)
    severityChart(w, report)
    cameraActivity(w, report)
    healthTable(w, report)
    w.heading(`Incident summary reports (${report.incidents.length})`)
    if (!report.incidents.length) {
      w.para('No incidents match this period and these filters.', { size: 9.5, color: COLOR.muted })
    } else {
      w.para('Summaries are assembled from recorded fields of existing alerts and investigations. No text in this report was written by an AI.', { size: 8.5, color: COLOR.muted, gap: 2 })
      for (const i of report.incidents) incident(w, i)
    }
  }

  const pages = doc.getPages()
  pages.forEach((page, idx) => {
    page.drawLine({ start: { x: M, y: M + 14 }, end: { x: PAGE_W - M, y: M + 14 }, thickness: 0.4, color: COLOR.line })
    const label = `VI Platform · Simulated demo data, not real observations · ${formatDay(report.generatedAt)}`
    page.drawText(w.safe(label), { x: M, y: M, size: 7.5, font, color: COLOR.muted })
    const num = `Page ${idx + 1} of ${pages.length}`
    page.drawText(num, { x: PAGE_W - M - font.widthOfTextAtSize(num, 7.5), y: M, size: 7.5, font, color: COLOR.muted })
  })
  return doc.save()
}

export const reportFileName = (report: Report, incidentId?: string) => {
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const d = new Date(report.period.start)
  const start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return incidentId ? `vi-incident-${slug(incidentId)}-${start}.pdf` : `vi-report-${report.period.mode}-${start}.pdf`
}
