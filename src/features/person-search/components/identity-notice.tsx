import { ShieldAlert } from 'lucide-react'

import { cn } from '@/lib/utils'

/** Standing reminder that results are possible visual matches, not identification. */
export function IdentityNotice({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div role="note" className={cn('flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2.5', className)}>
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" />
      <p className="text-xs leading-relaxed text-foreground/90">
        <span className="font-semibold">Possible visual matches only. Not identity confirmation.</span>{' '}
        {compact
          ? 'Similarity is based on clothing and appearance and is simulated.'
          : 'Results compare clothing and general appearance in simulated demo footage. No facial recognition or person identification is performed, and a similar appearance does not establish who someone is. A trained operator must verify any match on the original footage before acting.'}
      </p>
    </div>
  )
}
