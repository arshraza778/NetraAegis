import { Link } from 'react-router-dom'

import { SEVERITY_META } from '@/features/dashboard/lib/presentation'

import { CHART } from '../lib/palette'
import { niceMax } from '../lib/scale'
import type { CameraActivityRow, SeveritySlice, TrendBucket } from '../types'

/**
 * Charts are plain SVG/CSS. Text and gridlines use `currentColor`, so the same
 * component reads correctly on the dark screen and on white paper. Each chart has
 * a text summary and a hidden data table for screen readers.
 */

const W = 640
const H = 240
const L = 34
const R = 8
const T = 10
const B = 28

export function TrendChart({ buckets }: { buckets: TrendBucket[] }) {
  const plotW = W - L - R
  const plotH = H - T - B
  const totalEvents = buckets.reduce((n, b) => n + b.events, 0)
  const totalAlerts = buckets.reduce((n, b) => n + b.alerts, 0)
  const max = niceMax(Math.max(0, ...buckets.map((b) => b.events)))
  const step = buckets.length ? plotW / buckets.length : plotW
  const barW = Math.max(1.5, Math.min(34, step * 0.68))
  const stride = Math.max(1, Math.ceil(buckets.length / Math.floor(plotW / 44)))
  const y = (v: number) => T + plotH - (v / max) * plotH

  return (
    <figure className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Event trend: ${totalEvents} events and ${totalAlerts} alerts across ${buckets.length} intervals`} className="h-auto w-full" data-testid="trend-chart">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line x1={L} x2={W - R} y1={y((max * i) / 4)} y2={y((max * i) / 4)} stroke="currentColor" strokeOpacity={0.14} />
            <text x={L - 6} y={y((max * i) / 4) + 3} textAnchor="end" fontSize={10} fill="currentColor" fillOpacity={0.65}>{Math.round(((max * i) / 4) * 10) / 10}</text>
          </g>
        ))}
        {buckets.map((b, i) => {
          const x = L + i * step + (step - barW) / 2
          const other = b.events - b.alerts
          return (
            <g key={b.start}>
              <rect x={L + i * step} y={T} width={step} height={plotH} fill="transparent">
                <title>{`${b.title}: ${b.events} event${b.events === 1 ? '' : 's'}, ${b.alerts} alert${b.alerts === 1 ? '' : 's'}`}</title>
              </rect>
              {other > 0 && <rect x={x} y={y(other)} width={barW} height={(other / max) * plotH} rx={1.5} fill={CHART.events} />}
              {b.alerts > 0 && <rect x={x} y={y(b.events)} width={barW} height={(b.alerts / max) * plotH} rx={1.5} fill={CHART.alerts} />}
              {i % stride === 0 && (
                <text x={x + barW / 2} y={H - 10} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.65}>{b.label}</text>
              )}
            </g>
          )
        })}
        {totalEvents === 0 && (
          <text x={W / 2} y={T + plotH / 2} textAnchor="middle" fontSize={13} fill="currentColor" fillOpacity={0.7}>
            {buckets.length ? 'No events recorded in this period' : 'No data for this range'}
          </text>
        )}
      </svg>
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground print:text-slate-600">
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm" style={{ background: CHART.events }} /> Events</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm" style={{ background: CHART.alerts }} /> Alerts</span>
        <span className="ml-auto">{totalEvents} events · {totalAlerts} alerts</span>
      </figcaption>
      <table className="sr-only">
        <caption>Events and alerts per interval</caption>
        <thead><tr><th>Interval</th><th>Events</th><th>Alerts</th></tr></thead>
        <tbody>{buckets.map((b) => <tr key={b.start}><td>{b.title}</td><td>{b.events}</td><td>{b.alerts}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}

export function SeverityChart({ slices }: { slices: SeveritySlice[] }) {
  const total = slices.reduce((n, s) => n + s.count, 0)
  const R0 = 52
  const C = 2 * Math.PI * R0
  // Each arc starts where the previous one ended.
  const arcs = slices.reduce<{ slice: SeveritySlice; len: number; offset: number }[]>((acc, slice) => {
    if (slice.count === 0) return acc
    const prev = acc[acc.length - 1]
    acc.push({ slice, len: slice.share * C, offset: prev ? prev.offset + prev.len : 0 })
    return acc
  }, [])
  return (
    <figure className="flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 140 140" role="img" aria-label={`Severity distribution of ${total} events`} className="size-36 shrink-0" data-testid="severity-chart">
        <circle cx={70} cy={70} r={R0} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={18} />
        {total > 0 &&
          arcs.map(({ slice, len, offset }) => (
            <circle key={slice.severity} cx={70} cy={70} r={R0} fill="none" stroke={CHART.severity[slice.severity]} strokeWidth={18} strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)">
              <title>{`${SEVERITY_META[slice.severity].label}: ${slice.count}`}</title>
            </circle>
          ))}
        <text x={70} y={68} textAnchor="middle" fontSize={24} fontWeight={600} fill="currentColor">{total}</text>
        <text x={70} y={85} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.65}>events</text>
      </svg>
      <figcaption className="min-w-40 flex-1">
        <ul className="flex flex-col gap-2 text-xs">
          {slices.map((s) => (
            <li key={s.severity} className="flex items-center gap-2" data-testid={`severity-${s.severity}`}>
              <span className="size-2.5 rounded-sm" style={{ background: CHART.severity[s.severity] }} />
              <span className="flex-1">{SEVERITY_META[s.severity].label}</span>
              <span className="font-mono tabular-nums">{s.count}</span>
              <span className="w-10 text-right font-mono text-muted-foreground tabular-nums print:text-slate-600">{Math.round(s.share * 100)}%</span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  )
}

export function CameraActivityBars({ rows, linkCameras = true }: { rows: CameraActivityRow[]; linkCameras?: boolean }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground print:text-slate-600">No cameras match the filters.</p>
  const max = Math.max(1, ...rows.map((r) => r.events))
  return (
    <ul className="flex flex-col gap-1.5" aria-label="Events per camera" data-testid="camera-activity">
      {rows.map((r) => {
        const label = (
          <>
            <span className="size-1.5 shrink-0 rounded-full" style={{ background: CHART.health[r.health] }} aria-hidden />
            <span className="font-mono">{r.camera.id}</span>
            <span className="truncate text-muted-foreground print:text-slate-600">{r.camera.name}</span>
          </>
        )
        return (
          <li key={r.camera.id} className="grid grid-cols-[minmax(0,13rem)_1fr_auto] items-center gap-3 text-xs">
            {linkCameras ? (
              <Link to={`/cameras/${r.camera.id}`} className="flex min-w-0 items-center gap-1.5 hover:text-primary focus-visible:text-primary focus-visible:outline-none">{label}</Link>
            ) : (
              <span className="flex min-w-0 items-center gap-1.5">{label}</span>
            )}
            <span className="flex h-2.5 overflow-hidden rounded-full bg-current/10" role="presentation">
              <span style={{ width: `${((r.events - r.alerts) / max) * 100}%`, background: CHART.events }} />
              <span style={{ width: `${(r.alerts / max) * 100}%`, background: CHART.alerts }} />
            </span>
            <span className="w-28 text-right font-mono text-[11px] tabular-nums">
              {r.events} event{r.events === 1 ? '' : 's'}{r.alerts ? ` · ${r.alerts} alert${r.alerts === 1 ? '' : 's'}` : ''}{r.connected ? '' : ' · offline'}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
