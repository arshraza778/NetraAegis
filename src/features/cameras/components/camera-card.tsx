import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'

import { CameraFeed } from '@/features/dashboard/components/camera-feed'
import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { Camera } from '@/features/dashboard/types'

import { getCameraHealth } from '../data/camera-health'
import { isConnected } from '../lib/presentation'
import { ConnectionLabel, HealthBadge } from './health-badge'

interface CameraCardProps {
  camera: Camera
  now: number
  /** Directory query string to restore when returning from the detail view */
  directorySearch: string
}

export function CameraCard({ camera, now, directorySearch }: CameraCardProps) {
  const health = getCameraHealth(camera.id)

  return (
    <Link
      to={`/cameras/${camera.id}`}
      state={{ directorySearch }}
      aria-label={`Open ${camera.name} (${camera.id})`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <div className="relative">
        <CameraFeed camera={camera} now={now} />
        <span className="absolute inset-0 bg-primary/0 transition-colors group-hover:bg-primary/5" />
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground group-hover:text-primary">{camera.name}</p>
            <p className="font-mono text-[11px] text-muted-foreground">{camera.id}</p>
          </div>
          {camera.status === 'alert' && (
            <span className="shrink-0 rounded bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">ALERT</span>
          )}
        </div>
        <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" />
          <span className="truncate">
            {camera.location} · {ZONE_LABELS[camera.zone]}
          </span>
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <ConnectionLabel connected={isConnected(camera)} />
          <HealthBadge health={health} />
        </div>
      </div>
    </Link>
  )
}
