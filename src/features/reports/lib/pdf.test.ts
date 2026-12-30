import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'

import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { dashboardStore } from '@/features/dashboard/store'

import { reportFromStores } from './fixture'
import { generateReportPdf, reportFileName } from './pdf'
import { resolvePeriod, toDay } from './period'

const allTime = () => {
  const times = dashboardStore.getState().events.map((e) => e.timestamp)
  return resolvePeriod({ view: 'daily', date: '', from: toDay(Math.min(...times) - 6 * 3600_000), to: toDay(Math.max(...times)) }, Date.now())
}

describe('generateReportPdf', () => {
  it('produces a valid multi-page PDF with metadata that says the data is simulated', async () => {
    const report = reportFromStores(allTime())
    const bytes = await generateReportPdf(report, { cameras: DEMO_CAMERAS })
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-')
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(2)
    expect(doc.getTitle()).toContain('Security Activity Report')
    expect(doc.getSubject()).toMatch(/simulated/i)
  })

  it('exports a single incident as a shorter document', async () => {
    const report = reportFromStores(allTime())
    const full = await PDFDocument.load(await generateReportPdf(report, { cameras: DEMO_CAMERAS }))
    const one = await PDFDocument.load(await generateReportPdf(report, { cameras: DEMO_CAMERAS, incidentId: 'evt-002' }))
    expect(one.getTitle()).toContain('EVT-002')
    expect(one.getPageCount()).toBeLessThan(full.getPageCount())
  })

  it('handles an empty period, an inverted range and unsupported characters without throwing', async () => {
    const empty = reportFromStores(resolvePeriod({ view: 'daily', date: '2001-01-01', from: '', to: '' }, Date.now()))
    expect((await PDFDocument.load(await generateReportPdf(empty, { cameras: DEMO_CAMERAS }))).getPageCount()).toBeGreaterThanOrEqual(1)
    const inverted = reportFromStores(resolvePeriod({ view: 'daily', date: '', from: '2026-12-12', to: '2026-12-01' }, Date.now()))
    await expect(generateReportPdf(inverted, { cameras: DEMO_CAMERAS })).resolves.toBeInstanceOf(Uint8Array)

    const report = reportFromStores(allTime())
    report.incidents[0] = { ...report.incidents[0], title: 'Gate → breach ✓ 漢字 😀 ' + 'x'.repeat(300), summary: 'long '.repeat(400) }
    await expect(generateReportPdf(report, { cameras: DEMO_CAMERAS })).resolves.toBeInstanceOf(Uint8Array)
  })

  it('names files from the period', () => {
    const report = reportFromStores(resolvePeriod({ view: 'weekly', date: '2026-12-12', from: '', to: '' }, Date.now()))
    expect(reportFileName(report)).toBe('vi-report-weekly-2026-12-07.pdf')
    expect(reportFileName(report, 'evt-002')).toBe('vi-incident-evt-002-2026-12-07.pdf')
  })
})
