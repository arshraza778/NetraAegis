import { useMemo } from 'react'
import { Activity, Cctv, ScanEye, ShieldAlert, type LucideIcon } from 'lucide-react'

import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

import { DEMO_CAMERAS, DEMO_SYSTEM } from '../data/demo-data'
import { dashboardActions, selectOpenAlerts, useDashboard } from '../store'

type Tone = 'primary' | 'success' | 'warning' | 'destructive' | 'info'

const TONE_CLASSES: Record<Tone, { icon: string; bar: string }> = {
  primary: { icon: 'bg-primary-subtle text-primary', bar: 'bg-primary' },
  success: { icon: 'bg-success/12 text-success', bar: 'bg-success' },
  warning: { icon: 'bg-warning/12 text-warning', bar: 'bg-warning' },
  destructive: { icon: 'bg-destructive/12 text-destructive', bar: 'bg-destructive' },
  info: { icon: 'bg-info/12 text-info', bar: 'bg-info' },
}

interface StatusCardProps {
  label: string
  value: string
  detail: string
  icon: LucideIcon
  tone: Tone
  /** 0–100, renders a thin meter */
  meter?: number
  meterLabel?: string
  onClick?: () => void
  actionLabel?: string
}

function StatusCard({
  label,
  value,
  detail,
  icon: Icon,
  tone,
  meter,
  meterLabel,
  onClick,
  actionLabel,
}: StatusCardProps) {
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'group flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-left transition-colors',
        onClick && 'cursor-pointer hover:border-primary/40 hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {value}
          </p>
        </div>
        <div className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', TONE_CLASSES[tone].icon)}>
          <Icon className="size-4.5" />
        </div>
      </div>
      {meter !== undefined && (
        <div className="space-y-1">
          <div
            className="h-1 overflow-hidden rounded-full bg-muted"
            role="meter"
            aria-valuenow={meter}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={meterLabel}
          >
            <div className={cn('h-full rounded-full', TONE_CLASSES[tone].bar)} style={{ width: `${meter}%` }} />
          </div>
        </div>
      )}
      <div className="flex items-center justify-between gap-2 text-xs">
        <p className="truncate text-muted-foreground">{detail}</p>
        {onClick && (
          <span className="shrink-0 text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            {actionLabel} →
          </span>
        )}
      </div>
    </Comp>
  )
}

export function StatusCards() {
  const events = useDashboard((s) => s.events)
  const counts = useDashboard((s) => s.detectionCounts)

  const openAlerts = useMemo(() => selectOpenAlerts(events), [events])
  const highAlerts = openAlerts.filter((a) => a.severity === 'high').length

  const total = DEMO_CAMERAS.length
  const offline = DEMO_CAMERAS.filter((c) => c.status === 'offline')
  const online = total - offline.length
  const detections = Object.values(counts).reduce((sum, n) => sum + n, 0)

  return (
    <div className="grid grid-cols-1 gap-4 @min-[600px]:grid-cols-2 @min-[1000px]:grid-cols-4">
      <StatusCard
        label="Cameras online"
        value={`${online} / ${total}`}
        detail={
          offline.length
            ? `${offline.length} offline · ${offline.map((c) => c.name).join(', ')}`
            : 'All cameras streaming'
        }
        icon={Cctv}
        tone="primary"
        meter={(online / total) * 100}
        meterLabel="Cameras online"
        onClick={offline[0] ? () => dashboardActions.selectCamera(offline[0].id) : undefined}
        actionLabel="Locate"
      />
      <StatusCard
        label="Active alerts"
        value={String(openAlerts.length)}
        detail={openAlerts.length ? `${highAlerts} high priority · awaiting review` : 'No alerts awaiting review'}
        icon={ShieldAlert}
        tone={highAlerts ? 'destructive' : openAlerts.length ? 'warning' : 'success'}
        onClick={() => dashboardActions.setFeedFilter('alert')}
        actionLabel="Show in feed"
      />
      <StatusCard
        label="AI detections today"
        value={formatNumber(detections)}
        detail={`People ${formatNumber(counts.people)} · Vehicles ${formatNumber(counts.vehicles)}`}
        icon={ScanEye}
        tone="info"
        onClick={() => dashboardActions.setAiPanelOpen(true)}
        actionLabel="Open insights"
      />
      <StatusCard
        label="System health"
        value={`${DEMO_SYSTEM.uptimePercent}%`}
        detail={`Storage ${DEMO_SYSTEM.storageUsedPercent}% used · ${DEMO_SYSTEM.retentionDays}-day retention`}
        icon={Activity}
        tone="success"
        meter={DEMO_SYSTEM.storageUsedPercent}
        meterLabel="NVR storage used"
      />
    </div>
  )
}
