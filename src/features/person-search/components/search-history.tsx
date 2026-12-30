import { History, ImageIcon, RotateCcw, Trash2, Type } from 'lucide-react'

import { getCamera } from '@/features/dashboard/data/demo-data'
import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import { useNow } from '@/hooks/use-now'
import { formatRelative } from '@/lib/format'

import { personSearchActions as actions, usePersonSearch } from '../store'
import type { SearchHistoryEntry } from '../types'

function entryTitle(e: SearchHistoryEntry) {
  if (!e.image) return e.description || 'Photo search'
  return e.description ? `Photo ${e.image.name} + “${e.description}”` : `Photo: ${e.image.name}`
}

function filterSummary(e: SearchHistoryEntry) {
  const parts = [e.filters.range === 'custom' ? 'Custom range' : `Last ${e.filters.range}`]
  if (e.filters.cameraIds.length === 1) parts.push(getCamera(e.filters.cameraIds[0])?.id ?? '')
  else if (e.filters.cameraIds.length > 1) parts.push(`${e.filters.cameraIds.length} cameras`)
  if (e.filters.zone !== 'all') parts.push(ZONE_LABELS[e.filters.zone])
  if (e.filters.minConfidence > 0) parts.push(`≥${Math.round(e.filters.minConfidence * 100)}%`)
  return parts.join(' · ')
}

export function SearchHistory() {
  const history = usePersonSearch((s) => s.history)
  const searching = usePersonSearch((s) => s.status === 'searching')
  const now = useNow(30_000)

  return (
    <section aria-label="Search history">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
          <History className="size-3.5" /> Search history
        </h2>
        {history.length > 0 && (
          <button type="button" onClick={actions.clearHistory} className="text-[11px] text-muted-foreground hover:text-destructive">
            Clear history
          </button>
        )}
      </div>
      {history.length === 0 ? (
        <p className="rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
          Searches you run appear here so you can repeat them.
        </p>
      ) : (
        <ul className="space-y-1">
          {history.map((e) => (
            <li key={e.id} className="group/h relative">
              <button
                type="button"
                disabled={searching}
                onClick={() => actions.rerun(e)}
                aria-label={`Run again: ${entryTitle(e)}`}
                className="flex w-full items-center gap-2.5 rounded-md border border-transparent px-2 py-1.5 pr-8 text-left transition-colors hover:border-border hover:bg-accent disabled:opacity-60"
              >
                {e.image ? (
                  <img src={e.image.dataUrl} alt="" className="size-8 shrink-0 rounded object-cover" />
                ) : (
                  <span className="flex size-8 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
                    {e.method === 'image' ? <ImageIcon className="size-4" /> : <Type className="size-4" />}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium">
                    {entryTitle(e)}
                  </span>
                  <span className="block truncate text-[10.5px] text-muted-foreground">
                    {e.resultCount} {e.resultCount === 1 ? 'result' : 'results'} · {filterSummary(e)} · {formatRelative(e.createdAt, now)}
                  </span>
                </span>
                <RotateCcw className="size-3.5 shrink-0 text-muted-foreground opacity-0 group-hover/h:opacity-100" />
              </button>
              <button
                type="button"
                onClick={() => actions.removeHistory(e.id)}
                aria-label="Remove from history"
                className="absolute top-1/2 right-1 -translate-y-1/2 rounded p-1 text-muted-foreground opacity-0 transition-opacity group-hover/h:opacity-100 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none"
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
