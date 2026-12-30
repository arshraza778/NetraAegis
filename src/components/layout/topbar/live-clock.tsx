import { useNow } from '@/hooks/use-now'
import { formatDate, formatTime } from '@/lib/format'

export function LiveClock() {
  const now = useNow(1000)
  return (
    <div className="hidden flex-col items-end px-2 leading-tight sm:flex" aria-label="Current time">
      <span className="font-mono text-xs text-foreground tabular-nums">{formatTime(now)}</span>
      <span className="text-[10.5px] text-muted-foreground">{formatDate(now)}</span>
    </div>
  )
}
