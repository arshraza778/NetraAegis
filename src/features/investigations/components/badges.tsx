import { Check, Clock } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

import { confidenceLevel, REVIEW_META, SEVERITY_META, STATUS_META } from '../lib/presentation'
import type { InvestigationSeverity, InvestigationStatus, ReviewState } from '../types'

export function SeverityBadge({ severity, className }: { severity: InvestigationSeverity; className?: string }) {
  const m = SEVERITY_META[severity]
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium', m.chip, className)}>
      <span className={cn('size-1.5 rounded-full', severity === 'critical' ? 'bg-white' : m.dot)} aria-hidden />
      {m.label}
    </span>
  )
}

export function StatusBadge({ status }: { status: InvestigationStatus }) {
  const m = STATUS_META[status]
  return (
    <Badge variant={m.variant}>
      <m.icon aria-hidden /> {m.label}
    </Badge>
  )
}

export function ReviewBadge({ state }: { state: ReviewState }) {
  const m = REVIEW_META[state]
  return (
    <Badge variant={m.variant}>
      <m.icon aria-hidden /> {m.label}
    </Badge>
  )
}

export function AckBadge({ acknowledged }: { acknowledged: boolean }) {
  return acknowledged ? (
    <Badge variant="success">
      <Check aria-hidden /> Acknowledged
    </Badge>
  ) : (
    <Badge variant="warning">
      <Clock aria-hidden /> Awaiting acknowledgement
    </Badge>
  )
}

/** Percentage plus a level word, so colour is never the only signal. */
export function ConfidenceBar({ value, className, compact }: { value: number; className?: string; compact?: boolean }) {
  const level = confidenceLevel(value)
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <span className={cn('font-mono text-xs font-semibold tabular-nums', level.text)}>{Math.round(value * 100)}%</span>
      <div className={cn('h-1.5 overflow-hidden rounded-full bg-muted', compact ? 'w-10' : 'w-20')} aria-hidden>
        <div className={cn('h-full rounded-full', level.bar)} style={{ width: `${value * 100}%` }} />
      </div>
      <span className="text-[11px] text-muted-foreground">{level.label}</span>
    </div>
  )
}
