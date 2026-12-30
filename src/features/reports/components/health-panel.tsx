import { Link } from 'react-router-dom'

import { HEALTH_META } from '@/features/cameras/lib/presentation'

import { CHART } from '../lib/palette'
import type { CameraHealthSummary } from '../types'

export function HealthPanel({ health }: { health: CameraHealthSummary }) {
  const parts = [
    { level: 'healthy', count: health.healthy },
    { level: 'degraded', count: health.degraded },
    { level: 'critical', count: health.critical },
  ] as const
  return (
    <div className="flex flex-col gap-4" data-testid="health-panel">
      {health.total === 0 ? (
        <p className="text-sm text-muted-foreground">No cameras match the filters.</p>
      ) : (
        <>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-current/10" role="img" aria-label={`${health.healthy} healthy, ${health.degraded} degraded, ${health.critical} critical of ${health.total} cameras`}>
            {parts.map((p) => (
              <span key={p.level} style={{ width: `${(p.count / health.total) * 100}%`, background: CHART.health[p.level] }} />
            ))}
          </div>
          <ul className="grid grid-cols-3 gap-2 text-xs">
            {parts.map((p) => (
              <li key={p.level} className="rounded-lg border border-border px-2.5 py-2 print:border-slate-300">
                <p className="flex items-center gap-1.5 text-muted-foreground print:text-slate-600"><span className="size-2 rounded-sm" style={{ background: CHART.health[p.level] }} /> {HEALTH_META[p.level].label}</p>
                <p className="font-mono text-lg font-semibold tabular-nums">{p.count}</p>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-muted-foreground print:text-slate-600">
            {health.offline} offline · average score {health.averageScore ?? 'n/a'} · average 30-day uptime {health.averageUptime30d ?? 'n/a'}%. Current status from simulated telemetry; it does not depend on the date or severity filter.
          </p>
          {health.attention.length > 0 && (
            <ul className="flex flex-col divide-y divide-border rounded-lg border border-border print:divide-slate-200 print:border-slate-300" aria-label="Cameras needing attention">
              {health.attention.slice(0, 5).map((a) => (
                <li key={a.camera.id} className="px-3 py-2 text-xs">
                  <p className="flex items-center gap-2">
                    <Link to={`/cameras/${a.camera.id}`} className="font-medium hover:text-primary focus-visible:outline-none"><span className="font-mono">{a.camera.id}</span> · {a.camera.name}</Link>
                    <span className="ml-auto font-medium" style={{ color: CHART.health[a.level] }}>{HEALTH_META[a.level].label} · {a.score}</span>
                  </p>
                  {a.issue && <p className="text-muted-foreground print:text-slate-600">{a.issue}</p>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
