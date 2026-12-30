import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

import { cn } from '@/lib/utils'

import { scopeQuery } from '../lib/report'
import type { Report } from '../types'

/** The four headline figures. Each links to the page that owns those records, filtered to this report's scope. */
export function StatCards({ report }: { report: Report }) {
  const { stats, health, period, filters } = report
  const query = scopeQuery(period, filters).toString()
  const cards = [
    { id: 'events', label: 'Total events', value: stats.events, suffix: '', sub: `${stats.highSeverity} high severity`, to: `/events?${query}`, cta: 'Event History', tone: '' },
    { id: 'alerts', label: 'Alerts', value: stats.alerts, suffix: '', sub: `${stats.activeAlerts} active, ${stats.alerts - stats.activeAlerts} handled`, to: `/alerts?${query}`, cta: 'Alerts', tone: stats.activeAlerts ? 'text-warning' : '' },
    { id: 'resolved', label: 'Resolved incidents', value: stats.resolvedIncidents, suffix: `of ${stats.incidents}`, sub: `${stats.inProgressIncidents} in progress · ${stats.openIncidents} open`, to: '/investigations', cta: 'Investigations', tone: 'text-success' },
    { id: 'health', label: 'Camera health', value: health.healthy, suffix: `of ${health.total} healthy`, sub: `${health.degraded} degraded · ${health.critical} critical`, to: '/cameras', cta: 'Live Cameras', tone: health.critical ? 'text-red-300' : '' },
  ]
  return (
    <div className="grid grid-cols-2 gap-3 @min-[900px]:grid-cols-4" data-testid="stat-cards">
      {cards.map((c) => (
        <Link key={c.id} to={c.to} data-testid={`stat-${c.id}`} className="group rounded-xl border border-border bg-card p-4 transition-colors hover:bg-surface-raised focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none">
          <p className="flex items-center justify-between text-xs text-muted-foreground">
            {c.label}
            <ArrowUpRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-label={`Open ${c.cta}`} />
          </p>
          <p className={cn('mt-1 font-mono text-2xl font-semibold tabular-nums', c.tone)}>
            <span data-testid={`stat-${c.id}-value`}>{c.value}</span>
            {c.suffix && <span className="ml-1.5 font-sans text-xs font-normal text-muted-foreground">{c.suffix}</span>}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{c.sub}</p>
        </Link>
      ))}
    </div>
  )
}
