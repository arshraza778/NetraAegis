import { Crosshair, PanelRightClose, Sparkles } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

import {
  DEMO_ANOMALIES,
  DEMO_SHIFT_SUMMARY,
  DETECTION_LABELS,
  getCamera,
} from '../data/demo-data'
import { SEVERITY_META, STATUS_META } from '../lib/presentation'
import { dashboardActions, useDashboard } from '../store'
import type { DetectionCategory } from '../types'

/**
 * Right-hand AI intelligence panel. Collapsed to a slim rail by default;
 * all insights are simulated.
 */
export function AiIntelligencePanel() {
  const open = useDashboard((s) => s.aiPanelOpen)

  return (
    <aside
      aria-label="AI intelligence"
      className={cn(
        'hidden h-full shrink-0 border-l border-border bg-sidebar transition-[width] duration-200 lg:block',
        open ? 'w-[340px]' : 'w-14',
      )}
    >
      {open ? <ExpandedPanel /> : <CollapsedRail />}
    </aside>
  )
}

function CollapsedRail() {
  return (
    <div className="flex h-full flex-col items-center py-3">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={() => dashboardActions.setAiPanelOpen(true)}
            aria-expanded={false}
            aria-label="Expand AI intelligence panel"
            className="group flex flex-col items-center gap-3 rounded-lg px-2 py-3 text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span className="relative flex size-8 items-center justify-center rounded-lg bg-primary-subtle text-primary">
              <Sparkles className="size-4" />
              <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-warning text-[9px] font-bold text-warning-foreground">
                {DEMO_ANOMALIES.length}
              </span>
            </span>
            <span className="text-xs font-medium tracking-wide [writing-mode:vertical-rl]">AI Intelligence</span>
          </button>
        </TooltipTrigger>
        <TooltipContent side="left">Expand AI insights</TooltipContent>
      </Tooltip>
    </div>
  )
}

function ExpandedPanel() {
  const counts = useDashboard((s) => s.detectionCounts)
  const selectedId = useDashboard((s) => s.selectedCameraId)
  const selected = getCamera(selectedId)

  const entries = Object.entries(counts) as [DetectionCategory, number][]
  const max = Math.max(...entries.map(([, n]) => n))

  return (
    <div className="flex h-full w-[340px] flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2.5 border-b border-border px-4">
        <span className="flex size-7 items-center justify-center rounded-md bg-primary-subtle text-primary">
          <Sparkles className="size-4" />
        </span>
        <h2 className="text-sm font-semibold">AI Intelligence</h2>
        <Badge variant="muted" className="text-[10px]">Simulated</Badge>
        <Button
          variant="ghost"
          size="icon-sm"
          className="ml-auto text-muted-foreground"
          aria-label="Collapse AI intelligence panel"
          aria-expanded
          onClick={() => dashboardActions.setAiPanelOpen(false)}
        >
          <PanelRightClose />
        </Button>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto p-4 pb-24">
        <Section title="Shift summary">
          <p className="rounded-lg border border-primary/20 bg-primary-subtle p-3 text-xs leading-relaxed text-accent-foreground">
            {DEMO_SHIFT_SUMMARY}
          </p>
        </Section>

        <Section title="Anomalies" aside={`${DEMO_ANOMALIES.length} flagged`}>
          <ul className="space-y-2">
            {DEMO_ANOMALIES.map((a) => {
              const camera = getCamera(a.cameraId)
              const sev = SEVERITY_META[a.severity]
              return (
                <li key={a.id} className="rounded-lg border border-border bg-card p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] font-medium">{a.title}</p>
                    <span className={cn('shrink-0 rounded px-1.5 py-px text-[10px] font-medium', sev.chip)}>{sev.label}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{a.detail}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {a.cameraId} · {Math.round(a.confidence * 100)}% conf.
                    </span>
                    {camera && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 gap-1 px-2 text-[11px] text-primary hover:text-primary"
                        onClick={() => dashboardActions.selectCamera(camera.id)}
                      >
                        <Crosshair className="size-3" /> Locate
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </Section>

        <Section title="Detections today">
          <ul className="space-y-2.5">
            {entries.map(([key, value]) => (
              <li key={key}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-muted-foreground">{DETECTION_LABELS[key]}</span>
                  <span className="font-mono text-foreground tabular-nums">{formatNumber(value)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn('h-full rounded-full', key === 'faces' ? 'bg-warning' : 'bg-primary')}
                    style={{ width: `${Math.max(2, (value / max) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Selected camera">
          {selected ? (
            <div className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-center gap-2">
                <selected.icon className="size-4 text-primary" />
                <p className="text-[13px] font-medium">{selected.name}</p>
                <span className={cn('ml-auto text-[11px]', STATUS_META[selected.status].text)}>
                  {STATUS_META[selected.status].label}
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <Stat label="People in view" value={selected.peopleInView} />
                <Stat label="Vehicles in view" value={selected.vehiclesInView} />
                <Stat label="Active detections" value={selected.detections.length} />
                <Stat label="Frame rate" value={selected.fps ? `${selected.fps} fps` : '—'} />
              </dl>
              <Button
                size="sm"
                className="mt-3 w-full"
                disabled={selected.status === 'offline'}
                onClick={() => dashboardActions.openViewer(selected.id)}
              >
                Open enlarged view
              </Button>
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
              Select a camera in the grid or on the map to see its insights.
            </p>
          )}
        </Section>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          All insights are simulated for demonstration. No AI models are running.
        </p>
      </div>
    </div>
  )
}

function Section({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{title}</h3>
        {aside && <span className="text-[11px] text-muted-foreground">{aside}</span>}
      </div>
      {children}
    </section>
  )
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-md bg-muted/60 px-2 py-1.5">
      <dt className="text-[10.5px] text-muted-foreground">{label}</dt>
      <dd className="font-mono text-sm text-foreground tabular-nums">{value}</dd>
    </div>
  )
}
