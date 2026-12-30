import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

import { ORIGIN_META } from '../lib/presentation'
import type { EventSource } from '../types'

/**
 * Marks an event as a real observation or a simulation. Simulated events use the
 * same amber "simulated" treatment as the evidence frames elsewhere in the app.
 */
export function SourceBadge({ source, className }: { source: EventSource; className?: string }) {
  const meta = ORIGIN_META[source.origin]
  return (
    <Badge variant={meta.variant} title={source.detail} className={cn('text-[10.5px]', className)} data-origin={source.origin}>
      <meta.icon /> {meta.label}
    </Badge>
  )
}
