import { Link } from 'react-router-dom'
import { Video } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { EVENT_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import { formatDate, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { PATTERN_KIND_LABEL } from '../lib/labels'
import type { Pattern, ReviewRecord } from '../types'
import { ConfidenceMeter, ReviewStatusBadge, SecurityBadge, SimulatedBadge, UncertaintyBadge } from './shared'

interface PatternListProps {
  patterns: Pattern[]
  reviews: Record<string, ReviewRecord>
  selectedId: string | null
  onOpen: (id: string) => void
}

export function PatternList({ patterns, reviews, selectedId, onOpen }: PatternListProps) {
  return (
    <ul className="flex flex-col gap-2" aria-label="Proposed patterns">
      {patterns.map((p) => {
        const review = reviews[p.id]
        const status = review?.status ?? 'proposed'
        const title = review?.correction?.title ?? p.title
        return (
          <li
            key={p.id}
            data-testid="pattern"
            data-id={p.id}
            data-status={status}
            data-security={p.securityRelevance.relevant}
            onClick={() => onOpen(p.id)}
            className={cn('group flex cursor-pointer flex-col gap-2 rounded-xl border border-border bg-card p-3 transition-colors hover:bg-surface-raised', selectedId === p.id && 'border-primary/50 bg-primary-subtle/40', status === 'rejected' && 'opacity-70')}
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <button type="button" onClick={(e) => { e.stopPropagation(); onOpen(p.id) }} className="text-left text-sm font-medium group-hover:text-primary focus-visible:underline focus-visible:outline-none">{title}</button>
              <Badge variant="outline" className="text-[10.5px]">{PATTERN_KIND_LABEL[p.kind]}</Badge>
              <ReviewStatusBadge status={status} />
              <SimulatedBadge />
              {p.securityRelevance.relevant && <SecurityBadge reasons={p.securityRelevance.reasons} />}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
              <Link to={`/cameras/${p.cameraId}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 hover:text-primary focus-visible:outline-none"><Video className="size-3" /> <span className="font-mono">{p.cameraId}</span></Link>
              <span>{ZONE_LABELS[p.zone]}</span>
              <span>{EVENT_META[p.eventType].label}</span>
              <span className="font-mono">{p.timeBand}</span>
              <span>{p.observations} observation{p.observations === 1 ? '' : 's'}</span>
              {p.lastObserved !== undefined && <span>Last observed <time className="font-mono text-foreground" dateTime={new Date(p.lastObserved).toISOString()}>{formatDate(p.lastObserved)} {formatTime(p.lastObserved)}</time></span>}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <ConfidenceMeter value={p.confidence} basis={p.confidenceBasis} compact />
              <UncertaintyBadge uncertainty={p.uncertainty} />
              <span className="text-[11px] text-muted-foreground">Source: {p.evidenceSource.label}</span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
