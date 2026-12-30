import { useMemo, useState } from 'react'
import { Brain, Lock, SearchX } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useMediaQuery } from '@/hooks/use-media-query'
import { cn } from '@/lib/utils'

import { EnvironmentSection } from './components/environment-section'
import { Heatmap } from './components/heatmap'
import { MemoryBanner } from './components/memory-banner'
import { MemoryToolbar } from './components/memory-toolbar'
import { PatternList } from './components/pattern-list'
import { PatternPanel } from './components/pattern-panel'
import { PolicySection } from './components/policy-section'
import { ReviewDialog } from './components/review-dialog'
import { REVIEW_LABEL, REVIEW_STATUSES } from './lib/labels'
import { filterEnvironment, filterPatterns, filterTimeline } from './lib/memory'
import { DEFAULT_FILTERS } from './lib/params'
import { useMemory, useMemoryParams } from './lib/use-memory'
import { TimelineSection } from './components/timeline-section'
import type { MemoryFilters, MemoryTab, ReviewAction, ReviewStatus } from './types'

const TAB_LABEL: Record<MemoryTab, string> = {
  environment: 'Environmental Memory',
  patterns: 'Activity Patterns',
  timeline: 'Memory Timeline',
  policy: 'Security Policy Memory',
}

/** AI Memory: what the simulated environment declares, what simple counting rules propose, and how operators review it. */
export function AiMemoryPage() {
  const { tab, filters, patternId, update } = useMemoryParams()
  const { memory, entries, reviews } = useMemory(filters.from, filters.to)
  const docked = useMediaQuery('(min-width: 1360px)')

  // Keep typed text locally so fast typing is never overwritten by the URL round trip.
  const [query, setQuery] = useState(filters.query)
  const effective = useMemo<MemoryFilters>(() => ({ ...filters, query }), [filters, query])
  const [decision, setDecision] = useState<{ id: string; action: ReviewAction } | null>(null)

  const environment = useMemo(() => filterEnvironment(memory.environment, effective), [memory.environment, effective])
  const patterns = useMemo(() => filterPatterns(memory.patterns, effective, reviews), [memory.patterns, effective, reviews])
  const timeline = useMemo(() => filterTimeline(memory.timeline, effective), [memory.timeline, effective])
  const statusCounts = useMemo(() => {
    const base = filterPatterns(memory.patterns, { ...effective, status: 'all' }, reviews)
    const counts: Record<ReviewStatus | 'all', number> = { all: base.length, proposed: 0, approved: 0, rejected: 0, corrected: 0 }
    for (const p of base) counts[reviews[p.id]?.status ?? 'proposed'] += 1
    return counts
  }, [memory.patterns, effective, reviews])
  const heatEntries = useMemo(
    () => memory.scoped.filter((e) => (effective.camera === 'all' || e.camera?.id === effective.camera) && (effective.zone === 'all' || e.zone === effective.zone)),
    [memory.scoped, effective.camera, effective.zone],
  )

  const selected = patternId ? memory.patterns.find((p) => p.id === patternId) : undefined
  const deciding = decision ? memory.patterns.find((p) => p.id === decision.id) : undefined

  const change = (patch: Partial<MemoryFilters>) => {
    if (patch.query !== undefined) setQuery(patch.query)
    update(patch)
  }
  const clear = () => {
    setQuery('')
    update({ ...DEFAULT_FILTERS })
  }
  const panel = selected ? (
    <PatternPanel key={selected.id} pattern={selected} review={reviews[selected.id]} entries={entries} onAction={(action) => setDecision({ id: selected.id, action })} onClose={docked ? () => update({ patternId: null }) : undefined} />
  ) : null

  const tabCount: Record<MemoryTab, number | undefined> = { environment: memory.environment.length, patterns: memory.patterns.length, timeline: memory.timeline.length, policy: undefined }
  const { retained } = memory
  const span = retained.earliest !== undefined && retained.latest !== undefined ? `${Math.round(retained.minutes)} minutes` : 'no records'

  return (
    <div className="@container h-full overflow-y-auto">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 p-5 pb-24 @min-[1100px]:p-6 @min-[1100px]:pb-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight"><Brain className="size-5 text-primary" /> AI Memory</h1>
            <p className="mt-0.5 text-sm text-muted-foreground" data-testid="memory-summary">
              {memory.environment.length} environment items · {memory.patterns.length} proposed patterns from {memory.scoped.length} existing events ({span} of records retained)
            </p>
          </div>
        </div>

        <MemoryBanner />

        <div role="tablist" aria-label="AI Memory sections" className="flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1">
          {(Object.keys(TAB_LABEL) as MemoryTab[]).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => update({ tab: t })}
              className={cn('flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground', tab === t && 'bg-primary-subtle text-accent-foreground')}
            >
              {t === 'policy' && <Lock className="size-3.5" />}
              {TAB_LABEL[t]}
              {tabCount[t] !== undefined && <span className="font-mono text-[10.5px] opacity-70">{tabCount[t]}</span>}
            </button>
          ))}
        </div>

        {tab !== 'policy' && <MemoryToolbar tab={tab} filters={effective} onChange={change} onClear={clear} />}

        {tab === 'environment' && (
          <section aria-label="Environmental Memory" className="flex flex-col gap-4">
            <p className="text-xs text-muted-foreground">What the simulated site declares about itself. “Declared” facts come from the layout and camera records; “Derived” ones are computed from them. None of this was learned, and access restrictions are kept on the Security Policy tab.</p>
            <EnvironmentSection items={environment} />
          </section>
        )}

        {tab === 'patterns' && (
          <section aria-label="Activity Patterns" className="flex flex-col gap-5">
            <p className="text-xs text-muted-foreground" data-testid="patterns-intro">
              Patterns are proposed by a fixed rule: the same event title recorded at least 4 times at one camera. They are not machine learning. The retained records span {span}, so they show repetition inside that window, not daily or weekly routines. You decide what to keep.
            </p>
            <Heatmap scoped={heatEntries} />
            <div role="tablist" aria-label="Review status" className="flex flex-wrap gap-1">
              {(['all', ...REVIEW_STATUSES] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={filters.status === s}
                  onClick={() => change({ status: s })}
                  className={cn('h-8 rounded-md border border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground', filters.status === s && 'border-primary/40 bg-primary-subtle text-accent-foreground')}
                >
                  {s === 'all' ? 'All' : REVIEW_LABEL[s]} <span className="font-mono text-[10.5px] opacity-70">{statusCounts[s]}</span>
                </button>
              ))}
            </div>
            <div className={cn('grid gap-5', docked && 'grid-cols-[minmax(0,1fr)_480px] items-start')}>
              <div className="min-w-0">
                {patterns.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-10 text-center" data-testid="patterns-empty">
                    <SearchX className="size-6 text-muted-foreground" />
                    <p className="text-sm font-medium">No patterns match these filters</p>
                    <p className="max-w-md text-xs text-muted-foreground">{memory.patterns.length === 0 ? 'No camera has an event title that repeats often enough in the selected dates.' : 'Try widening the dates or clearing a filter.'}</p>
                    <Button variant="outline" size="sm" onClick={clear}>Clear filters</Button>
                  </div>
                ) : (
                  <PatternList patterns={patterns} reviews={reviews} selectedId={patternId} onOpen={(id) => update({ patternId: id }, { replace: false })} />
                )}
              </div>
              {docked && (
                <aside aria-label="Pattern details" className="sticky top-0 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-xl border border-border bg-card p-4 pb-20">
                  {panel ?? <p className="px-4 py-16 text-center text-sm text-muted-foreground">{patternId ? 'This pattern is not in the current records.' : 'Select a pattern to see its evidence, confidence, uncertainty and review options.'}</p>}
                </aside>
              )}
            </div>
          </section>
        )}

        {tab === 'timeline' && (
          <section aria-label="Memory Timeline" className="flex flex-col gap-4">
            <p className="text-xs text-muted-foreground">When each camera first has evidence, when patterns became visible, where coverage was lost and what operators decided. Every entry points at an existing record.</p>
            <TimelineSection entries={timeline} />
          </section>
        )}

        {tab === 'policy' && <PolicySection entries={memory.scoped} />}
      </div>

      {tab === 'patterns' && !docked && (
        <Dialog open={Boolean(patternId)} onOpenChange={(open) => !open && update({ patternId: null })}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl" aria-describedby={undefined}>
            <DialogTitle className="sr-only">Pattern details</DialogTitle>
            {panel ?? <p className="py-6 text-center text-sm text-muted-foreground">This pattern is not in the current records.</p>}
          </DialogContent>
        </Dialog>
      )}

      <ReviewDialog pattern={deciding} review={deciding ? reviews[deciding.id] : undefined} action={decision?.action ?? null} onClose={() => setDecision(null)} />
    </div>
  )
}
