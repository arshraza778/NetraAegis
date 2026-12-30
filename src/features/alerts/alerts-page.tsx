import { useMemo, useState } from 'react'
import { BellOff, FlaskConical, SearchX, Siren } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { DEMO_SOCIETY } from '@/features/dashboard/data/demo-data'
import { useMediaQuery } from '@/hooks/use-media-query'
import { cn } from '@/lib/utils'

import { AlertList } from './components/alert-list'
import { AlertPanel } from './components/alert-panel'
import { AlertsToolbar } from './components/alerts-toolbar'
import { applyAlertFilters, DEFAULT_ALERT_FILTERS, summarizeAlerts } from './lib/alerts'
import { useAlertEntries, useAlertParams } from './lib/use-alerts'
import type { AlertFilters } from './types'

/** Alerts Management: triage, acknowledge, resolve, reopen and annotate the platform's alerts. */
export function AlertsPage() {
  const { alerts, entries, links, investigations } = useAlertEntries()
  const { filters, alertId, update } = useAlertParams()
  // The detail panel is docked beside the list on wide screens and a dialog otherwise.
  const docked = useMediaQuery('(min-width: 1360px)')

  // Keep typed text locally so fast typing is never overwritten by the URL round trip.
  const [query, setQuery] = useState(filters.query)
  const effective = useMemo(() => ({ ...filters, query }), [filters, query])
  const visible = useMemo(() => applyAlertFilters(alerts, effective), [alerts, effective])
  const stats = useMemo(() => summarizeAlerts(alerts), [alerts])
  const selected = alertId ? alerts.find((a) => a.event.id === alertId) : undefined

  const change = (patch: Partial<AlertFilters>) => {
    if (patch.query !== undefined) setQuery(patch.query)
    update(patch)
  }
  const clear = () => {
    setQuery('')
    update({ ...DEFAULT_ALERT_FILTERS, status: filters.status, sort: filters.sort })
  }
  const open = (id: string) => update({ alertId: id }, { replace: false })
  const close = () => update({ alertId: null })

  const stat = (label: string, value: number, tone?: string) => (
    <div className="rounded-lg border border-border bg-card px-3 py-2">
      <p className={cn('font-mono text-lg font-semibold tabular-nums', tone)}>{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  )

  const panel = selected ? (
    <AlertPanel key={selected.event.id} entry={selected} entries={entries} investigations={investigations} links={links} onClose={docked ? close : undefined} />
  ) : null

  return (
    <div className="@container h-full overflow-y-auto">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 p-5 @min-[1100px]:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight"><Siren className="size-5 text-primary" /> Alerts</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {DEMO_SOCIETY.name} · {stats.all} alerts · {stats.active} awaiting review
            </p>
          </div>
          <p className="flex items-center gap-1.5 rounded-md border border-warning/30 bg-warning/10 px-2.5 py-1 text-xs text-amber-300">
            <FlaskConical className="size-3.5" /> Simulated alerts: not real security incidents
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 @min-[700px]:grid-cols-4">
          {stat('Active', stats.active, 'text-warning')}
          {stat('Acknowledged', stats.acknowledged)}
          {stat('Resolved', stats.resolved, 'text-success')}
          {stat('High severity, active', stats.highActive, 'text-red-300')}
        </div>

        <AlertsToolbar filters={effective} alerts={alerts} onChange={change} onClear={clear} />

        <p className="text-xs text-muted-foreground" aria-live="polite">
          {visible.length === alerts.length ? `${visible.length} alerts` : `${visible.length} of ${alerts.length} alerts match`}
        </p>

        <div className={cn('grid gap-5', docked && 'grid-cols-[minmax(0,1fr)_460px] items-start')}>
          <div className="min-w-0">
            {alerts.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-10 text-center">
                <BellOff className="size-6 text-muted-foreground" />
                <p className="text-sm font-medium">No alerts have been raised</p>
                <p className="max-w-sm text-xs text-muted-foreground">Alerts appear here when the platform logs one. The Overview feed produces simulated alerts while it is live.</p>
              </div>
            ) : visible.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-10 text-center">
                <SearchX className="size-6 text-muted-foreground" />
                <p className="text-sm font-medium">No alerts match these filters</p>
                <Button variant="outline" size="sm" onClick={() => change({ ...DEFAULT_ALERT_FILTERS })}>Show all alerts</Button>
              </div>
            ) : (
              <AlertList alerts={visible} selectedId={alertId} onOpen={open} />
            )}
          </div>

          {docked && (
            <aside aria-label="Alert details" className="sticky top-0 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-xl border border-border bg-card p-4 pb-20">
              {panel ?? (
                <div className="flex flex-col items-center gap-2 px-4 py-16 text-center text-sm text-muted-foreground">
                  <Siren className="size-6" />
                  <p>{alertId ? 'This alert is no longer in the platform.' : 'Select an alert to see its evidence, related events, investigation and notes.'}</p>
                </div>
              )}
            </aside>
          )}
        </div>
      </div>

      {!docked && (
        <Dialog open={Boolean(selected) || Boolean(alertId)} onOpenChange={(next) => !next && close()}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl" aria-describedby={undefined}>
            <DialogTitle className="sr-only">Alert details</DialogTitle>
            {panel ?? <p className="py-6 text-center text-sm text-muted-foreground">This alert is no longer in the platform.</p>}
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
