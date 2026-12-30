import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { Camera } from '@/features/dashboard/types'
import { formatShortTime } from '@/lib/format'

import { getCameraHealth } from '../data/camera-health'
import { HEALTH_META, isConnected } from '../lib/presentation'
import { ConnectionLabel, HealthBadge } from './health-badge'

interface CameraTableProps {
  cameras: Camera[]
  directorySearch: string
}

export function CameraTable({ cameras, directorySearch }: CameraTableProps) {
  const navigate = useNavigate()

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead className="border-b border-border text-[11px] tracking-wider text-muted-foreground uppercase">
          <tr>
            <th className="px-4 py-3 font-medium">Camera</th>
            <th className="px-4 py-3 font-medium">Location</th>
            <th className="px-4 py-3 font-medium">Connection</th>
            <th className="px-4 py-3 font-medium">Health</th>
            <th className="px-4 py-3 font-medium">Stream</th>
            <th className="px-4 py-3 font-medium">Recording</th>
            <th className="w-10 px-4 py-3" aria-hidden />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {cameras.map((camera) => {
            const health = getCameraHealth(camera.id)
            const connected = isConnected(camera)
            const href = `/cameras/${camera.id}`
            return (
              <tr
                key={camera.id}
                onClick={() => navigate(href, { state: { directorySearch } })}
                className="group cursor-pointer transition-colors hover:bg-surface-raised"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary-subtle text-primary">
                      <camera.icon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <Link
                        to={href}
                        state={{ directorySearch }}
                        onClick={(e) => e.stopPropagation()}
                        className="font-medium text-foreground group-hover:text-primary focus-visible:underline focus-visible:outline-none"
                      >
                        {camera.name}
                      </Link>
                      <p className="font-mono text-[11px] text-muted-foreground">{camera.id}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <p className="text-[13px]">{camera.location}</p>
                  <p className="text-[11px] text-muted-foreground">{ZONE_LABELS[camera.zone]}</p>
                </td>
                <td className="px-4 py-3">
                  <ConnectionLabel connected={connected} />
                  {!connected && camera.lastSeen && (
                    <p className="font-mono text-[10.5px] text-muted-foreground">since {formatShortTime(camera.lastSeen)}</p>
                  )}
                </td>
                <td className="px-4 py-3">
                  <HealthBadge health={health} />
                  {health.issues.length > 0 && (
                    <p className={`mt-1 max-w-56 truncate text-[11px] ${HEALTH_META[health.level].text}`}>{health.issues[0]}</p>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                  {camera.resolution} · {connected ? `${camera.fps} fps` : '—'}
                </td>
                <td className="px-4 py-3 text-xs">
                  {health.recording === 'recording' ? (
                    <span className="text-foreground">Recording</span>
                  ) : (
                    <span className="text-destructive">Interrupted</span>
                  )}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
