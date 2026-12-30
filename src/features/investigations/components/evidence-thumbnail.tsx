import { VideoOff } from 'lucide-react'

import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import type { EvidenceItem, EvidenceSubject } from '../types'

const BOX: Record<Exclude<EvidenceSubject, 'offline' | 'none'>, { w: number; h: number; label: string; top: number }> = {
  person: { w: 11, h: 42, label: 'Person', top: 36 },
  vehicle: { w: 32, h: 30, label: 'Vehicle', top: 46 },
  group: { w: 40, h: 42, label: 'Group', top: 36 },
  motion: { w: 14, h: 40, label: 'Motion', top: 38 },
  object: { w: 9, h: 12, label: 'Object', top: 62 },
}

/**
 * Simulated evidence frame drawn from camera tint and a placeholder detection box.
 * It is NOT footage. The "SIMULATED" tag is part of the image so it survives screenshots.
 */
export function EvidenceThumbnail({ evidence, large, className }: { evidence: EvidenceItem; large?: boolean; className?: string }) {
  const hue = evidence.camera?.hue ?? 260
  const Icon = evidence.camera?.icon
  const box = evidence.subject !== 'offline' && evidence.subject !== 'none' ? BOX[evidence.subject] : undefined
  const left = box ? Math.min(Math.max(evidence.x * 100 - box.w / 2, 4), 96 - box.w) : 0
  const text = large ? 'text-xs' : 'text-[9px]'

  return (
    <div
      className={cn('relative aspect-video w-full overflow-hidden rounded-md bg-[#07070b]', className)}
      style={{
        backgroundImage: `radial-gradient(ellipse 90% 70% at 50% 110%, hsl(${hue} 45% 22% / 0.9), transparent 70%), radial-gradient(ellipse 60% 50% at 20% 0%, hsl(${hue} 30% 14% / 0.7), transparent 70%)`,
      }}
      role="img"
      aria-label={`Simulated placeholder frame from ${evidence.cameraId}: ${evidence.description}`}
    >
      <div
        className="absolute inset-x-[-30%] bottom-[-10%] h-[70%] origin-bottom opacity-50"
        style={{
          transform: 'perspective(220px) rotateX(58deg)',
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      {Icon && <Icon className={cn('absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[60%] text-white/[0.07]', large ? 'size-32' : 'size-12')} strokeWidth={1} />}
      <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.02)_0px,rgba(255,255,255,0.02)_1px,transparent_1px,transparent_3px)]" />

      {evidence.subject === 'offline' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 text-muted-foreground">
          <VideoOff className={large ? 'size-9' : 'size-5'} />
          <span className={cn('font-medium', large ? 'text-sm' : 'text-[10px]')}>No frame available</span>
        </div>
      )}
      {box && (
        <div className="absolute rounded-[3px] border border-primary/90 bg-primary/10" style={{ left: `${left}%`, top: `${box.top}%`, width: `${box.w}%`, height: `${box.h}%` }}>
          <span className={cn('absolute -top-4 left-0 rounded-sm bg-primary px-1 whitespace-nowrap text-white', large ? 'text-[11px]' : 'text-[8px]')}>{box.label}</span>
        </div>
      )}

      <span className={cn('absolute top-1 left-1 rounded bg-black/70 px-1 font-mono text-white/90', text)}>{evidence.cameraId}</span>
      <span className={cn('absolute top-1 right-1 rounded bg-warning/90 px-1 font-mono font-semibold tracking-wide text-black', large ? 'text-[10px]' : 'text-[8px]')}>SIMULATED</span>
      <span className={cn('absolute bottom-1 left-1 rounded bg-black/70 px-1 font-mono text-white/80', text)}>{formatTime(evidence.timestamp)}</span>
    </div>
  )
}
