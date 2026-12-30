import { Link } from 'react-router-dom'
import { Camera, CircleAlert, ClipboardCheck, Sparkles, Waypoints } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import { formatDate, formatTime } from '@/lib/format'

import { buildGrowth } from '../lib/timeline'
import type { TimelineEntry, TimelineKind } from '../types'
import { SimulatedBadge } from './shared'

const KIND: Record<TimelineKind, { label: string; icon: typeof Camera; variant: 'muted' | 'subtle' | 'warning' | 'info' | 'success' }> = {
  evidence: { label: 'First evidence', icon: Camera, variant: 'muted' },
  pattern: { label: 'Pattern visible', icon: Waypoints, variant: 'subtle' },
  insight: { label: 'Seeded insight', icon: Sparkles, variant: 'info' },
  coverage: { label: 'Coverage lost', icon: CircleAlert, variant: 'warning' },
  review: { label: 'Operator decision', icon: ClipboardCheck, variant: 'success' },
}

/** Cumulative cameras with evidence and patterns visible over time. */
function GrowthChart({ entries }: { entries: TimelineEntry[] }) {
  const points = buildGrowth(entries)
  if (points.length < 2) return <p className="text-xs text-muted-foreground">Not enough records in these filters to draw a trend.</p>
  const W = 640
  const H = 170
  const L = 28
  const R = 10
  const T = 10
  const B = 26
  const t0 = points[0].at
  const t1 = points[points.length - 1].at
  const max = Math.max(1, ...points.map((p) => Math.max(p.cameras, p.patterns)))
  const x = (at: number) => L + (t1 === t0 ? 0 : ((at - t0) / (t1 - t0)) * (W - L - R))
  const y = (v: number) => T + (H - T - B) - (v / max) * (H - T - B)
  const path = (key: 'cameras' | 'patterns') =>
    points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(p.at)} ${y(i === 0 ? 0 : points[i - 1][key])} L ${x(p.at)} ${y(p[key])}`).join(' ') + ` L ${W - R} ${y(points[points.length - 1][key])}`
  const fmt = (at: number) => `${String(new Date(at).getHours()).padStart(2, '0')}:${String(new Date(at).getMinutes()).padStart(2, '0')}`
  const last = points[points.length - 1]
  return (
    <figure className="relative flex flex-col gap-2 overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Knowledge growth: ${last.cameras} cameras with evidence and ${last.patterns} patterns visible by ${fmt(t1)}`} className="h-auto w-full" data-testid="growth-chart">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={L} x2={W - R} y1={y(max * f)} y2={y(max * f)} stroke="currentColor" strokeOpacity={0.14} />
            <text x={L - 6} y={y(max * f) + 3} textAnchor="end" fontSize={10} fill="currentColor" fillOpacity={0.65}>{Math.round(max * f)}</text>
          </g>
        ))}
        <path d={path('cameras')} fill="none" stroke="#8b5cf6" strokeWidth={2} />
        <path d={path('patterns')} fill="none" stroke="#f59e0b" strokeWidth={2} />
        <text x={L} y={H - 8} fontSize={10} fill="currentColor" fillOpacity={0.65}>{fmt(t0)}</text>
        <text x={W - R} y={H - 8} textAnchor="end" fontSize={10} fill="currentColor" fillOpacity={0.65}>{fmt(t1)}</text>
      </svg>
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-[#8b5cf6]" /> Cameras with evidence ({last.cameras})</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-[#f59e0b]" /> Patterns visible ({last.patterns})</span>
      </figcaption>
      <table className="sr-only">
        <caption>Cumulative cameras with evidence and patterns visible</caption>
        <thead><tr><th>Time</th><th>Cameras</th><th>Patterns</th></tr></thead>
        <tbody>{points.map((p) => <tr key={`${p.at}-${p.cameras}-${p.patterns}`}><td>{fmt(p.at)}</td><td>{p.cameras}</td><td>{p.patterns}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}

export function TimelineSection({ entries }: { entries: TimelineEntry[] }) {
  if (!entries.length) {
    return <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground" data-testid="timeline-empty">No memory events match these filters.</p>
  }
  const days: { key: string; at: number; items: TimelineEntry[] }[] = []
  for (const e of entries) {
    const d = new Date(e.at)
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    const last = days[days.length - 1]
    if (last?.key === key) last.items.push(e)
    else days.push({ key, at: e.at, items: [e] })
  }
  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Knowledge growth" className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
        <div>
          <h3 className="text-sm font-semibold">How memory builds up</h3>
          <p className="text-[11px] text-muted-foreground">Cumulative cameras with their first record, and patterns reaching the proposal threshold, over the retained records.</p>
        </div>
        <GrowthChart entries={entries} />
      </section>
      <section aria-label="Memory timeline" className="rounded-xl border border-border bg-card" data-testid="memory-timeline">
        {days.map((day) => (
          <div key={day.key}>
            <h3 className="sticky top-0 z-10 border-b border-border bg-card/95 px-4 py-2 text-xs font-semibold backdrop-blur first:rounded-t-xl">{formatDate(day.at)}</h3>
            <ol className="relative px-4 py-2">
              <span className="absolute top-4 bottom-4 left-[88px] w-px bg-border" aria-hidden />
              {day.items.map((e) => {
                const meta = KIND[e.kind]
                return (
                  <li key={e.id} data-testid="timeline-entry" data-kind={e.kind} className="relative flex gap-3 py-2">
                    <time className="w-[68px] shrink-0 pt-0.5 text-right font-mono text-[11px] text-muted-foreground tabular-nums" dateTime={new Date(e.at).toISOString()}>{formatTime(e.at)}</time>
                    <span className="relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-accent-foreground ring-4 ring-card"><meta.icon className="size-3" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-medium">
                        {e.title}
                        <Badge variant={meta.variant} className="text-[10.5px]">{meta.label}</Badge>
                        {e.kind !== 'review' && <SimulatedBadge />}
                      </p>
                      <p className="text-xs text-muted-foreground">{e.detail}</p>
                      <p className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-muted-foreground">
                        {e.cameraId && <span className="font-mono">{e.cameraId}</span>}
                        {e.zone && <span>{ZONE_LABELS[e.zone]}</span>}
                        {e.link && <Link to={e.link.to} className="text-primary hover:underline">{e.link.label}</Link>}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
      </section>
    </div>
  )
}
