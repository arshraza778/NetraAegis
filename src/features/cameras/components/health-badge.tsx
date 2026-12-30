import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

import { HEALTH_META } from '../lib/presentation'
import type { CameraHealth } from '../types'

export function HealthBadge({ health, className }: { health: CameraHealth; className?: string }) {
  const meta = HEALTH_META[health.level]
  return (
    <Badge variant={meta.badge} className={cn('tabular-nums', className)} title={`Health score ${health.score} / 100`}>
      {meta.label} · {health.score}
    </Badge>
  )
}

export function ConnectionLabel({ connected, className }: { connected: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs', connected ? 'text-success' : 'text-muted-foreground', className)}>
      <span className={cn('size-1.5 rounded-full', connected ? 'bg-success' : 'bg-muted-foreground')} />
      {connected ? 'Online' : 'Offline'}
    </span>
  )
}
