import { FlaskConical, Lock } from 'lucide-react'

/** Always visible. Says what this page is and is not, and that policy is separate. */
export function MemoryBanner() {
  return (
    <div className="grid gap-3 @min-[900px]:grid-cols-2" data-testid="memory-banner">
      <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-amber-300">
        <FlaskConical className="mt-0.5 size-3.5 shrink-0" />
        <span>
          <b className="font-semibold">SIMULATED.</b> Everything here is seeded or counted from this demo’s simulated records. There is no machine learning and nothing was learned from the real world. Confidence is either a counting heuristic or a seeded value, never a model probability.
        </span>
      </p>
      <p className="flex items-start gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
        <Lock className="mt-0.5 size-3.5 shrink-0 text-primary" />
        <span>
          <b className="font-semibold text-foreground">Learned memory is separate from security policy.</b> Patterns only inform operators. They can never change permissions, alert rules or policies, and security-relevant decisions always need explicit human authorisation.
        </span>
      </p>
    </div>
  )
}
