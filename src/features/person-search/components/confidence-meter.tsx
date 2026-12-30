import { cn } from '@/lib/utils'

import { confidenceTone } from '../lib/presentation'

export function ConfidenceMeter({ value, className, compact }: { value: number; className?: string; compact?: boolean }) {
  const tone = confidenceTone(value)
  return (
    <div className={cn('flex items-center gap-2', className)} title={`${tone.label} · simulated score`}>
      <span className={cn('font-mono text-xs font-semibold tabular-nums', tone.text)}>{Math.round(value * 100)}%</span>
      <div className={cn('h-1.5 overflow-hidden rounded-full bg-muted', compact ? 'w-12' : 'w-20')} aria-hidden>
        <div className={cn('h-full rounded-full', tone.bar)} style={{ width: `${value * 100}%` }} />
      </div>
      {!compact && <span className="sr-only">{tone.label}</span>}
    </div>
  )
}
