import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ImageIcon, Loader2, ScanSearch, SearchX, Type, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getCamera } from '@/features/dashboard/data/demo-data'
import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'

import { IdentityNotice } from './components/identity-notice'
import { ResultCard } from './components/result-card'
import { SearchHistory } from './components/search-history'
import { SearchPanel } from './components/search-panel'
import { queryTerms } from './lib/search-engine'
import { useSearchResults, type ResultSort } from './lib/use-search-results'
import { DEFAULT_FILTERS, personSearchActions as actions, usePersonSearch } from './store'

/**
 * Person Search (DEMO / SIMULATED). Scripted clothing-similarity results over
 * invented appearance tracks; no facial recognition, identification or tracking.
 */
export function PersonSearchPage() {
  const navigate = useNavigate()
  const [sort, setSort] = useState<ResultSort>('confidence')
  const results = useSearchResults(sort)
  // Rank is always by similarity, so it matches the detail view's position
  const ranked = useSearchResults('confidence')
  const status = usePersonSearch((s) => s.status)
  const submitted = usePersonSearch((s) => s.submitted)
  const filters = usePersonSearch((s) => s.filters)
  const selectedId = usePersonSearch((s) => s.selectedId)

  const open = (id: string) => {
    actions.select(id)
    navigate(`/search/match/${id}`)
  }

  const chips: { key: string; label: string; clear: () => void }[] = []
  if (filters.range !== DEFAULT_FILTERS.range)
    chips.push({ key: 'range', label: filters.range === 'custom' ? 'Custom time range' : `Last ${filters.range}`, clear: () => actions.setFilters({ range: '24h' }) })
  for (const id of filters.cameraIds)
    chips.push({ key: id, label: `${id} · ${getCamera(id)?.name}`, clear: () => actions.setFilters({ cameraIds: filters.cameraIds.filter((c) => c !== id) }) })
  if (filters.zone !== 'all') chips.push({ key: 'zone', label: ZONE_LABELS[filters.zone], clear: () => actions.setFilters({ zone: 'all' }) })
  if (filters.minConfidence > 0)
    chips.push({ key: 'conf', label: `≥ ${Math.round(filters.minConfidence * 100)}% similarity`, clear: () => actions.setFilters({ minConfidence: 0 }) })

  const terms = submitted ? queryTerms(submitted).terms : []

  return (
    <div className="@container mx-auto w-full max-w-[1600px] p-4 @min-[700px]:p-6">
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <span className="hidden size-9 items-center justify-center rounded-lg bg-primary-subtle text-primary @min-[560px]:flex">
          <ScanSearch className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold">Person Search</h1>
          <p className="text-xs text-muted-foreground">Find possible appearances across the society’s 12 cameras by photo or clothing description.</p>
        </div>
        <Badge variant="warning" className="font-mono text-[10px] tracking-wide">DEMO / SIMULATED</Badge>
      </header>

      <IdentityNotice className="mb-5" />

      <div className="grid gap-5 @min-[980px]:grid-cols-[360px_1fr]">
        <aside className="@container space-y-6 self-start rounded-xl border border-border bg-card p-4 @min-[980px]:sticky @min-[980px]:top-4">
          <SearchPanel />
          <div className="border-t border-border pt-4">
            <SearchHistory />
          </div>
        </aside>

        <section aria-label="Search results" className="@container min-w-0">
          {status === 'searching' ? (
            <div className="space-y-3" role="status" aria-label="Searching">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 text-primary motion-safe:animate-spin" /> Scanning simulated footage from{' '}
                {filters.cameraIds.length || 12} cameras…
              </p>
              <div className="grid gap-3 @min-[640px]:grid-cols-2 @min-[1000px]:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="h-40 rounded-xl border border-border bg-card motion-safe:animate-pulse" />
                ))}
              </div>
            </div>
          ) : !submitted ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-16 text-center">
              <ScanSearch className="size-10 text-muted-foreground/60" />
              <h2 className="mt-3 text-sm font-semibold">Start a search</h2>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Upload a reference photo or describe clothing, choose a time range, cameras or zone, then select{' '}
                <span className="text-foreground">Search footage</span>. Results are scripted demo data.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold" data-testid="result-count">
                  {results.length} possible {results.length === 1 ? 'match' : 'matches'}
                </h2>
                <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                  {submitted.method === 'image' ? <ImageIcon className="size-3.5 shrink-0" /> : <Type className="size-3.5 shrink-0" />}
                  <span className="truncate">
                    for {submitted.method === 'image' ? `photo “${submitted.image?.name}”` : ''}
                    {submitted.method === 'image' && submitted.description ? ' + ' : ''}
                    {submitted.description ? `“${submitted.description}”` : ''}
                  </span>
                </span>
                <label className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                  Sort
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as ResultSort)}
                    className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Sort results"
                  >
                    <option value="confidence">Highest similarity</option>
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                  </select>
                </label>
              </div>

              {(chips.length > 0 || terms.length > 0) && (
                <div className="mb-3 flex flex-wrap items-center gap-1.5" aria-label="Active search terms and filters">
                  {terms.map((t) => (
                    <span key={t.label} className="rounded bg-primary-subtle px-1.5 py-0.5 text-[11px] text-accent-foreground" title={t.source === 'image' ? 'From the simulated photo profile' : 'From your description'}>
                      {t.label}
                      {t.source === 'image' && <span className="ml-1 text-muted-foreground">(photo · simulated)</span>}
                    </span>
                  ))}
                  {chips.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={c.clear}
                      aria-label={`Remove filter: ${c.label}`}
                      className="flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground hover:border-primary/50 hover:text-foreground"
                    >
                      {c.label} <X className="size-3" />
                    </button>
                  ))}
                </div>
              )}

              {results.length === 0 ? (
                <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-6 py-14 text-center">
                  <SearchX className="size-9 text-muted-foreground/60" />
                  <h3 className="mt-3 text-sm font-semibold">No possible matches with these filters</h3>
                  <p className="mt-1 max-w-sm text-xs text-muted-foreground">Try a longer time range, more cameras, all zones or a lower minimum similarity.</p>
                  {chips.length > 0 && (
                    <Button size="sm" variant="outline" className="mt-3" onClick={actions.resetFilters}>
                      Reset filters
                    </Button>
                  )}
                </div>
              ) : (
                <div className="grid gap-3 @min-[640px]:grid-cols-2 @min-[1000px]:grid-cols-3">
                  {results.map((r) => (
                    <ResultCard key={r.subject.id} result={r} rank={ranked.findIndex((x) => x.subject.id === r.subject.id) + 1} selected={r.subject.id === selectedId} onSelect={() => open(r.subject.id)} />
                  ))}
                </div>
              )}
              <p className="mt-4 text-center text-[11px] text-muted-foreground">
                Similarity scores are simulated and capped below 100%. Clothing similarity never identifies a person.
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
