import { VideoOff } from 'lucide-react'

import { formatShortTime, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import type { Camera } from '../types'

interface CameraFeedProps {
  camera: Camera
  now: number
  /** Larger typography for the enlarged viewer */
  size?: 'tile' | 'large'
  className?: string
}

/**
 * Visual placeholder for a camera stream. Nothing here is real video:
 * the scene, overlays and detections are drawn from simulated demo data.
 */
export function CameraFeed({ camera, now, size = 'tile', className }: CameraFeedProps) {
  const large = size === 'large'
  const Icon = camera.icon

  if (camera.status === 'offline') {
    return (
      <div
        className={cn(
          'relative flex aspect-video w-full flex-col items-center justify-center gap-1.5 overflow-hidden bg-[#08080c] text-muted-foreground',
          className,
        )}
      >
        <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.025)_0px,rgba(255,255,255,0.025)_1px,transparent_1px,transparent_3px)]" />
        <VideoOff className={large ? 'size-10' : 'size-6'} />
        <span className={cn('font-medium', large ? 'text-sm' : 'text-[11px]')}>Signal lost</span>
        {camera.lastSeen && (
          <span className={cn('font-mono', large ? 'text-xs' : 'text-[10px]')}>
            Last frame {formatShortTime(camera.lastSeen)}
          </span>
        )}
        <FeedLabel camera={camera} large={large} />
      </div>
    )
  }

  return (
    <div
      className={cn('relative aspect-video w-full overflow-hidden bg-[#07070b]', className)}
      style={{
        backgroundImage: `radial-gradient(ellipse 90% 70% at 50% 110%, hsl(${camera.hue} 45% 22% / 0.9), transparent 70%), radial-gradient(ellipse 60% 50% at 20% 0%, hsl(${camera.hue} 30% 14% / 0.7), transparent 70%)`,
      }}
    >
      {/* Perspective floor grid */}
      <div
        className="absolute inset-x-[-30%] bottom-[-10%] h-[70%] origin-bottom opacity-60"
        style={{
          transform: 'perspective(220px) rotateX(58deg)',
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      {/* Scene glyph */}
      <Icon
        className={cn(
          'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[60%] text-white/[0.07]',
          large ? 'size-40' : 'size-16',
        )}
        strokeWidth={1}
      />
      {/* Scanlines + sweeping scan bar + vignette */}
      <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.02)_0px,rgba(255,255,255,0.02)_1px,transparent_1px,transparent_3px)]" />
      <div className="absolute inset-x-0 top-0 h-[10%] bg-gradient-to-b from-transparent via-white/[0.04] to-transparent motion-safe:animate-scan" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.55))]" />

      {/* Simulated detections */}
      {camera.detections.map((d) => (
        <div
          key={d.id}
          className={cn(
            'absolute rounded-[3px] border',
            d.tone === 'alert' ? 'border-warning bg-warning/10' : 'border-primary/90 bg-primary/10',
          )}
          style={{
            left: `${d.box[0]}%`,
            top: `${d.box[1]}%`,
            width: `${d.box[2]}%`,
            height: `${d.box[3]}%`,
          }}
        >
          <span
            className={cn(
              'absolute -top-px left-0 -translate-y-full rounded-t-[3px] px-1 font-mono leading-tight whitespace-nowrap',
              large ? 'text-[11px]' : 'text-[8.5px]',
              d.tone === 'alert' ? 'bg-warning text-warning-foreground' : 'bg-primary text-white',
            )}
          >
            {d.label} {Math.round(d.confidence * 100)}%
          </span>
        </div>
      ))}

      {/* HUD */}
      <div className={cn('absolute inset-x-0 top-0 flex items-center justify-between', large ? 'p-3' : 'p-1.5')}>
        <span
          className={cn(
            'flex items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 font-semibold tracking-wide text-white backdrop-blur-sm',
            large ? 'text-xs' : 'text-[9px]',
          )}
        >
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full rounded-full bg-live opacity-75 motion-safe:animate-ping" />
            <span className="relative inline-flex size-1.5 rounded-full bg-live" />
          </span>
          LIVE
        </span>
        {camera.status === 'alert' && (
          <span
            className={cn(
              'ml-1 mr-auto rounded bg-warning px-1.5 py-0.5 font-semibold text-warning-foreground',
              large ? 'text-xs' : 'text-[9px]',
            )}
          >
            ALERT
          </span>
        )}
        <span
          className={cn(
            'rounded bg-black/55 px-1.5 py-0.5 font-mono text-white/85 tabular-nums backdrop-blur-sm',
            large ? 'text-xs' : 'text-[9px]',
          )}
        >
          {formatTime(now)}
        </span>
      </div>
      <FeedLabel camera={camera} large={large} />
    </div>
  )
}

function FeedLabel({ camera, large }: { camera: Camera; large: boolean }) {
  return (
    <div
      className={cn(
        'absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/75 to-transparent',
        large ? 'px-3 pt-8 pb-2.5' : 'px-2 pt-5 pb-1.5',
      )}
    >
      <div className="min-w-0">
        <p className={cn('truncate font-medium text-white', large ? 'text-sm' : 'text-[11px]')}>
          {camera.name}
        </p>
        <p className={cn('font-mono text-white/55', large ? 'text-xs' : 'text-[9px]')}>
          {camera.id} · {camera.resolution}
        </p>
      </div>
      <span
        className={cn(
          'shrink-0 rounded border font-mono font-semibold tracking-wider uppercase',
          large
            ? 'border-warning/40 bg-warning/15 px-1.5 py-0.5 text-[11px] text-amber-300'
            : 'border-white/20 bg-black/40 px-1 text-[7.5px] text-white/70',
        )}
      >
        Demo · Simulated
      </span>
    </div>
  )
}
